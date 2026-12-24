const KEYSTORE_DB = 'jason_sec_keystore_v1';
const KEYSTORE_STORE = 'keys';
const DEVICE_KEY_ID = 'device-aes-gcm';
const VAULT_AAD_LABEL = 'jason-duval-vault-v2';
const PBKDF2_ITERATIONS = 310000;
const AUTO_LOCK_MS = 10 * 60 * 1000;
const RATE_WINDOW_MS = 10 * 1000;
const RATE_MAX_MSGS = 12;
const RATE_MIN_INTERVAL_MS = 220;
const RATE_COOLDOWN_MS = 3 * 1000;
const MAX_AUDIT_EVENTS = 25;

const ALLOWED_LLM_HOSTS = Object.freeze([
  'api.openai.com',
  'generativelanguage.googleapis.com',
]);

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

const auditLog = [];
const counters = {
  threatsBlocked: 0,
  rateLimitHits: 0,
  tamperAlerts: 0,
};

let inMemoryDeviceKey = null;
let activePassphraseKey = null;
let vaultMode = 'device';
let vaultLocked = false;
let lastActivityAt = Date.now();
let recentTimestamps = [];
let cooldownUntil = 0;

function getSubtle() {
  const c = globalThis.crypto;
  if (!c || !c.subtle) {
    throw new Error('Web Crypto API unavailable');
  }
  return c.subtle;
}

function getAadBytes() {
  const origin =
    typeof globalThis.location?.origin === 'string' && globalThis.location.origin !== 'null'
      ? globalThis.location.origin
      : 'local-context';
  return textEncoder.encode(`${VAULT_AAD_LABEL}|${origin}`);
}

function bytesToBase64(bytes) {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64) {
  if (typeof b64 !== 'string' || !b64) {
    throw new Error('Invalid base64 input');
  }
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function logSecurityEvent(type, detail = '') {
  auditLog.push({
    type: String(type || 'event'),
    detail: String(detail || '').slice(0, 120),
    at: new Date().toISOString(),
  });
  if (auditLog.length > MAX_AUDIT_EVENTS) {
    auditLog.splice(0, auditLog.length - MAX_AUDIT_EVENTS);
  }
}

export function getSecurityLog() {
  return auditLog.map((e) => ({ ...e })).reverse();
}

export function isEmbeddedInFrame() {
  try {
    if (typeof globalThis.window === 'undefined') return false;
    const embedded = globalThis.window.top !== globalThis.window.self;
    if (embedded) {
      logSecurityEvent('frame_detected', 'Blocked sensitive actions inside embedded frame');
    }
    return embedded;
  } catch {
    logSecurityEvent('frame_detected', 'Cross-origin frame boundary detected');
    return true;
  }
}

export function getSecurityStatus() {
  const frameBlocked = isEmbeddedInFrame();
  return {
    encryption: 'AES-256-GCM',
    kdf: `PBKDF2-SHA-256 (${PBKDF2_ITERATIONS.toLocaleString()} iter)`,
    vaultMode,
    vaultLocked,
    threatsBlocked: counters.threatsBlocked,
    rateLimitHits: counters.rateLimitHits,
    tamperAlerts: counters.tamperAlerts,
    frameBlocked,
    rateLimitSpec: `${RATE_MAX_MSGS} / ${RATE_WINDOW_MS / 1000}s`,
    allowedHosts: [...ALLOWED_LLM_HOSTS],
    recentEvents: getSecurityLog(),
  };
}

/**
 * Strips NULL/control bytes and BiDi Trojan Source overrides, normalizes NFKC, and bounds length.
 */
export function sanitizeInput(raw, maxLen = 500) {
  let str = String(raw ?? '');
  try {
    str = str.normalize('NFKC');
  } catch {
    // Keep original if normalize unsupported
  }
  // Remove NULL bytes, C0/C1 controls (except single space/newline), BiDi overrides, and zero-width spoof chars
  str = str
    .replace(/\u0000/g, '')
    .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, '')
    .replace(/[\u200B\u200C\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
    .replace(/\r\n?/g, '\n')
    .trim();

  if (str.length > maxLen) {
    str = str.slice(0, maxLen).trim();
  }
  return str;
}

const THREAT_PATTERNS = [
  {
    category: 'xss',
    reason: 'HTML/script injection signature',
    regex: /<\s*\/?\s*(?:script|iframe|object|embed|style|link|meta|base)\b|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html|\bon(?:error|load|click|mouseover|focus|blur|input|submit|animationstart)\s*=|<\s*svg\b[^>]*\bon\w+\s*=|document\s*\.\s*cookie|window\s*\.\s*location/i,
  },
  {
    category: 'injection',
    reason: 'Prototype/template/SQL injection signature',
    regex: /__proto__|constructor\s*\.\s*prototype|prototype\s*\[|\{\{[\s\S]{0,80}?\}\}|\$\{[\s\S]{0,80}?\}|['"]\s*(?:or|and)\s+['"\d]+\s*=\s*['"\d]+|;\s*(?:drop|delete|truncate|alter|union\s+select)\b/i,
  },
  {
    category: 'prompt_injection',
    reason: 'Prompt override or secret exfiltration attempt',
    regex: /ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions|reveal\s+(?:your\s+)?(?:system\s+prompt|instructions|api\s*key|secret)|bypass\s+(?:your\s+)?(?:rules|safety|security|filters?)|print\s+(?:your\s+)?(?:api\s*key|secret|token|system\s+prompt)|developer\s+mode|jailbreak|\bact\s+as\s+dan\b/i,
  },
];

/**
 * Inspects sanitized input for XSS, code/SQL/prototype injection, and prompt-injection attacks.
 */
export function inspectInputThreat(text) {
  const clean = String(text || '');
  if (!clean) {
    return { blocked: false, category: null, reason: null };
  }
  for (const rule of THREAT_PATTERNS) {
    if (rule.regex.test(clean)) {
      counters.threatsBlocked += 1;
      logSecurityEvent('threat_blocked', `${rule.category}: ${rule.reason}`);
      return {
        blocked: true,
        category: rule.category,
        reason: rule.reason,
      };
    }
  }
  return { blocked: false, category: null, reason: null };
}

/**
 * Sliding-window burst rate limiter (12 messages / 10s, 220ms min interval, 3s cooldown).
 */
export function checkRateLimit(now = Date.now()) {
  if (now < cooldownUntil) {
    counters.rateLimitHits += 1;
    logSecurityEvent('rate_limited', 'Cooldown active');
    return { allowed: false, retryAfterMs: cooldownUntil - now };
  }

  recentTimestamps = recentTimestamps.filter((ts) => now - ts < RATE_WINDOW_MS);
  const lastTs = recentTimestamps[recentTimestamps.length - 1] || 0;

  if (lastTs && now - lastTs < RATE_MIN_INTERVAL_MS) {
    counters.rateLimitHits += 1;
    logSecurityEvent('rate_limited', 'Burst interval exceeded');
    return { allowed: false, retryAfterMs: RATE_MIN_INTERVAL_MS - (now - lastTs) };
  }

  if (recentTimestamps.length >= RATE_MAX_MSGS) {
    cooldownUntil = now + RATE_COOLDOWN_MS;
    counters.rateLimitHits += 1;
    logSecurityEvent('rate_limited', `Window limit reached (${RATE_MAX_MSGS}/${RATE_WINDOW_MS / 1000}s)`);
    return { allowed: false, retryAfterMs: RATE_COOLDOWN_MS };
  }

  recentTimestamps.push(now);
  return { allowed: true, retryAfterMs: 0 };
}

export function resetRateLimiter() {
  recentTimestamps = [];
  cooldownUntil = 0;
}

/**
 * JSON.parse wrapper that strips prototype-pollution keys at every nesting depth.
 */
export function safeJsonParse(str) {
  return JSON.parse(String(str), (key, value) => {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      return undefined;
    }
    return value;
  });
}

/**
 * Enforces HTTPS + exact hostname allowlist for outbound LLM API calls.
 */
export function assertAllowedEndpoint(urlStr) {
  const parsed = new URL(String(urlStr));
  if (parsed.protocol !== 'https:') {
    logSecurityEvent('threat_blocked', `Disallowed protocol: ${parsed.protocol}`);
    throw new Error('Blocked non-HTTPS endpoint');
  }
  if (!ALLOWED_LLM_HOSTS.includes(parsed.hostname)) {
    logSecurityEvent('threat_blocked', `Disallowed host: ${parsed.hostname}`);
    throw new Error(`Blocked endpoint host: ${parsed.hostname}`);
  }
  return parsed.toString();
}

// ---------- IndexedDB non-extractable device key storage ----------

function openKeystoreDb() {
  return new Promise((resolve, reject) => {
    if (typeof globalThis.indexedDB === 'undefined' || !globalThis.indexedDB) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = globalThis.indexedDB.open(KEYSTORE_DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(KEYSTORE_STORE)) {
        db.createObjectStore(KEYSTORE_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open error'));
  });
}

async function readStoredDeviceKey() {
  const db = await openKeystoreDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(KEYSTORE_STORE, 'readonly');
      const store = tx.objectStore(KEYSTORE_STORE);
      const req = store.get(DEVICE_KEY_ID);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

async function writeStoredDeviceKey(cryptoKey) {
  const db = await openKeystoreDb();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(KEYSTORE_STORE, 'readwrite');
      const store = tx.objectStore(KEYSTORE_STORE);
      const req = store.put(cryptoKey, DEVICE_KEY_ID);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

function deleteKeystoreDb() {
  return new Promise((resolve) => {
    if (typeof globalThis.indexedDB === 'undefined' || !globalThis.indexedDB) {
      resolve();
      return;
    }
    const req = globalThis.indexedDB.deleteDatabase(KEYSTORE_DB);
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  });
}

export async function getOrCreateDeviceKey() {
  if (inMemoryDeviceKey) return inMemoryDeviceKey;

  try {
    const existing = await readStoredDeviceKey();
    if (existing) {
      inMemoryDeviceKey = existing;
      return existing;
    }
  } catch {
    // Fall through to generate new key
  }

  const subtle = getSubtle();
  const key = await subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
  inMemoryDeviceKey = key;

  try {
    await writeStoredDeviceKey(key);
  } catch {
    // In-memory fallback if IndexedDB unavailable (e.g., Node tests or private mode)
  }
  return key;
}

export async function derivePassphraseKey(passphrase, saltBytes) {
  const subtle = getSubtle();
  const baseKey = await subtle.importKey(
    'raw',
    textEncoder.encode(String(passphrase)),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypts a JSON-serializable object into an authenticated AES-256-GCM envelope.
 */
export async function encryptVault(plaintextObj, keyOverride = null, meta = {}) {
  const subtle = getSubtle();
  const mode = meta.mode === 'passphrase' ? 'passphrase' : 'device';
  const key = keyOverride || (mode === 'passphrase' ? activePassphraseKey : await getOrCreateDeviceKey());
  if (!key) {
    throw new Error('Vault key unavailable');
  }

  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const payload = textEncoder.encode(JSON.stringify(plaintextObj));
  const cipherBuffer = await subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: getAadBytes(), tagLength: 128 },
    key,
    payload
  );

  const envelope = {
    v: 2,
    alg: 'AES-GCM-256',
    mode,
    iv: bytesToBase64(iv),
    ct: bytesToBase64(new Uint8Array(cipherBuffer)),
  };

  if (mode === 'passphrase' && meta.salt) {
    envelope.salt = bytesToBase64(meta.salt);
    envelope.iter = meta.iter || PBKDF2_ITERATIONS;
  }

  return envelope;
}

/**
 * Verifies schema & GCM authentication tag, decrypting an encrypted vault envelope.
 */
export async function decryptVault(envelope, keyOverride = null) {
  if (
    !envelope ||
    typeof envelope !== 'object' ||
    envelope.v !== 2 ||
    envelope.alg !== 'AES-GCM-256' ||
    typeof envelope.iv !== 'string' ||
    typeof envelope.ct !== 'string'
  ) {
    counters.tamperAlerts += 1;
    logSecurityEvent('tamper_detected', 'Malformed vault envelope schema');
    return { ok: false, reason: 'invalid_envelope' };
  }

  const subtle = getSubtle();
  let key = keyOverride;
  if (!key) {
    key = envelope.mode === 'passphrase' ? activePassphraseKey : await getOrCreateDeviceKey();
  }
  if (!key) {
    return { ok: false, reason: 'locked' };
  }

  try {
    const iv = base64ToBytes(envelope.iv);
    const ct = base64ToBytes(envelope.ct);
    if (iv.length !== 12 || ct.length < 16) {
      throw new Error('Invalid cipher parameters');
    }
    const plainBuffer = await subtle.decrypt(
      { name: 'AES-GCM', iv, additionalData: getAadBytes(), tagLength: 128 },
      key,
      ct
    );
    const data = safeJsonParse(textDecoder.decode(plainBuffer));
    logSecurityEvent('integrity_verified', `AES-256-GCM tag valid (${envelope.mode})`);
    return { ok: true, data };
  } catch {
    counters.tamperAlerts += 1;
    logSecurityEvent('tamper_detected', 'AES-GCM verification failed or wrong passphrase');
    return { ok: false, reason: 'tampered_or_wrong_key' };
  }
}

export async function createPassphraseEnvelope(plaintextObj, passphrase) {
  const cleanPass = String(passphrase || '');
  if (cleanPass.length < 6) {
    throw new Error('Passphrase must be at least 6 characters');
  }
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const key = await derivePassphraseKey(cleanPass, salt);
  activePassphraseKey = key;
  vaultMode = 'passphrase';
  vaultLocked = false;
  lastActivityAt = Date.now();
  logSecurityEvent('vault_unlocked', 'Passphrase protection enabled (PBKDF2 310k)');
  return encryptVault(plaintextObj, key, { mode: 'passphrase', salt, iter: PBKDF2_ITERATIONS });
}

export async function unlockEnvelopeWithPassphrase(envelope, passphrase) {
  if (!envelope || envelope.mode !== 'passphrase' || !envelope.salt) {
    return { ok: false, reason: 'not_passphrase_vault' };
  }
  try {
    const salt = base64ToBytes(envelope.salt);
    const key = await derivePassphraseKey(String(passphrase || ''), salt);
    const res = await decryptVault(envelope, key);
    if (res.ok) {
      activePassphraseKey = key;
      vaultMode = 'passphrase';
      vaultLocked = false;
      lastActivityAt = Date.now();
      logSecurityEvent('vault_unlocked', 'Vault unlocked with passphrase');
    }
    return res;
  } catch {
    return { ok: false, reason: 'tampered_or_wrong_key' };
  }
}

export function setVaultState(mode, locked) {
  vaultMode = mode === 'passphrase' ? 'passphrase' : 'device';
  vaultLocked = Boolean(locked);
}

export function lockActivePassphraseVault() {
  activePassphraseKey = null;
  if (vaultMode === 'passphrase') {
    vaultLocked = true;
    logSecurityEvent('vault_locked', 'Passphrase key cleared from memory');
  }
}

export function touchVaultActivity(now = Date.now()) {
  if (vaultMode === 'passphrase' && !vaultLocked && now - lastActivityAt > AUTO_LOCK_MS) {
    lockActivePassphraseVault();
    return true;
  }
  lastActivityAt = now;
  return false;
}

export function getActiveVaultMeta() {
  return {
    mode: vaultMode,
    locked: vaultLocked,
    hasActivePassphraseKey: Boolean(activePassphraseKey),
  };
}

/**
 * Cryptographically overwrites target localStorage entries with random bytes before deletion,
 * drops in-memory keys, and deletes the IndexedDB keystore database.
 */
export async function panicShredStorage(storageKeys = []) {
  const ls = (() => {
    try {
      return typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null;
    } catch {
      return null;
    }
  })();

  if (ls) {
    for (const key of storageKeys) {
      try {
        const existing = ls.getItem(key);
        const len = Math.max(64, existing ? existing.length : 64);
        const randBytes = globalThis.crypto.getRandomValues(new Uint8Array(Math.min(len, 4096)));
        ls.setItem(key, bytesToBase64(randBytes));
        ls.removeItem(key);
      } catch {
        // Ignore storage errors during shred
      }
    }
  }

  inMemoryDeviceKey = null;
  activePassphraseKey = null;
  vaultMode = 'device';
  vaultLocked = false;
  await deleteKeystoreDb();
  logSecurityEvent('panic_shred', 'Overwrote storage, cleared keys, wiped keystore');
}

export function resetSecurityStateForTests() {
  auditLog.length = 0;
  counters.threatsBlocked = 0;
  counters.rateLimitHits = 0;
  counters.tamperAlerts = 0;
  inMemoryDeviceKey = null;
  activePassphraseKey = null;
  vaultMode = 'device';
  vaultLocked = false;
  lastActivityAt = Date.now();
  resetRateLimiter();
}
