import {
  encryptVault,
  decryptVault,
  createPassphraseEnvelope,
  unlockEnvelopeWithPassphrase,
  lockActivePassphraseVault,
  setVaultState,
  getActiveVaultMeta,
  touchVaultActivity,
  panicShredStorage,
  safeJsonParse,
  logSecurityEvent,
} from './security.js';

const LEGACY_STORAGE_KEY = 'jason_duval_brain_v1';
const ENCRYPTED_STORAGE_KEY = 'jason_duval_brain_enc_v2';

export const STYLES = [
  'deadpan_minimal',
  'contextual_grounded',
  'dry_wit',
  'real_talk',
  'gta_lore',
];

export const STYLE_LABELS = {
  deadpan_minimal: 'Deadpan',
  contextual_grounded: 'Contextual',
  dry_wit: 'Dry Wit',
  real_talk: 'Real Talk',
  gta_lore: 'GTA Lore',
};

const MAX_LIST_ITEMS = 12;
const MAX_TRIGGERS = 25;
const MAX_TOPICS = 30;
const MAX_LEARNED_TOKENS = 160;
const MAX_PHRASE_SCORES = 120;

const INITIAL_PRIORS = {
  crisis_drama: { deadpan_minimal: 1.5, dry_wit: 0.7, real_talk: 0.5, contextual_grounded: 0.6 },
  grief_loss: { deadpan_minimal: 1.2, real_talk: 1.0, contextual_grounded: 0.6 },
  romance_affection: { real_talk: 1.4, deadpan_minimal: 0.85, gta_lore: 0.95 },
  advice_help: { contextual_grounded: 1.35, real_talk: 0.95, dry_wit: 0.7, deadpan_minimal: 0.5 },
  choice_ab: { contextual_grounded: 1.4, dry_wit: 0.8, deadpan_minimal: 0.4 },
  complaint_vent: { contextual_grounded: 1.2, dry_wit: 0.95, deadpan_minimal: 0.85, real_talk: 0.7 },
  good_news: { dry_wit: 1.0, deadpan_minimal: 1.0, contextual_grounded: 0.95, real_talk: 0.6 },
  threat_hostility: { deadpan_minimal: 1.1, dry_wit: 1.15, real_talk: 0.7 },
  tease_sarcasm: { dry_wit: 1.35, deadpan_minimal: 1.0 },
  callout_nonchalant: { dry_wit: 1.25, deadpan_minimal: 0.9, real_talk: 0.85 },
  personal_intro: { contextual_grounded: 1.45, dry_wit: 1.0, deadpan_minimal: 0.55 },
  personal_preference: { contextual_grounded: 1.35, dry_wit: 0.9, deadpan_minimal: 0.65 },
  money_grind: { gta_lore: 1.2, contextual_grounded: 1.0, dry_wit: 0.8, real_talk: 0.6 },
  heist_crime: { gta_lore: 1.35, real_talk: 0.85, deadpan_minimal: 0.6 },
  cops_paranoia: { gta_lore: 1.35, real_talk: 0.7, deadpan_minimal: 0.8 },
  driving_hangout: { gta_lore: 1.15, contextual_grounded: 0.9, dry_wit: 0.8, deadpan_minimal: 0.8 },
  food_chill: { gta_lore: 1.15, deadpan_minimal: 1.0, contextual_grounded: 0.85 },
  music_vibe: { gta_lore: 1.25, deadpan_minimal: 0.85, dry_wit: 0.7 },
  gta_lore: { gta_lore: 1.6, dry_wit: 0.7, deadpan_minimal: 0.6 },
  greeting: { deadpan_minimal: 1.3, contextual_grounded: 0.7, dry_wit: 0.55 },
  farewell: { deadpan_minimal: 1.15, gta_lore: 0.95, real_talk: 0.6 },
  gratitude_praise: { deadpan_minimal: 1.1, dry_wit: 0.8, real_talk: 0.8 },
  apology: { real_talk: 1.15, deadpan_minimal: 0.95, contextual_grounded: 0.75 },
  philosophical: { real_talk: 1.25, dry_wit: 0.85, deadpan_minimal: 0.75 },
  general: { deadpan_minimal: 1.15, contextual_grounded: 0.9, dry_wit: 0.85, real_talk: 0.45 },
};

let inMemoryFallback = null;
let cachedEnvelopeMeta = { mode: 'device', saltBytes: null, iter: null };
let persistChain = Promise.resolve();

function getStorage() {
  try {
    return typeof globalThis.localStorage !== 'undefined' && globalThis.localStorage !== null
      ? globalThis.localStorage
      : null;
  } catch {
    return null;
  }
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function buildInitialBandit() {
  const bandit = {};
  for (const [intent, priors] of Object.entries(INITIAL_PRIORS)) {
    bandit[intent] = {};
    for (const style of STYLES) {
      const prior = priors[style] ?? 0.35;
      bandit[intent][style] = {
        pulls: 2,
        rewardSum: Number((prior * 2).toFixed(3)),
      };
    }
  }
  return bandit;
}

export function createDefaultBrain() {
  return {
    version: 2,
    turns: 0,
    feedbackCount: 0,
    relationship: {
      trust: 55,
      warmth: 50,
    },
    userProfile: {
      character: 'Lucia',
      name: 'Lucia',
      alias: null,
      likes: [],
      dislikes: [],
      facts: [],
      topics: {},
      customTriggers: [],
    },
    bandit: buildInitialBandit(),
    globalStyleBias: {
      deadpan_minimal: 0.35,
      contextual_grounded: 0.30,
      dry_wit: 0.25,
      real_talk: 0.20,
      gta_lore: 0.18,
    },
    learnedTokens: {},
    phraseScores: {},
    llmConfig: {
      provider: 'none',
      apiKey: '',
      model: '',
    },
  };
}

function mergeWithDefaults(parsed) {
  const base = createDefaultBrain();
  if (!parsed || typeof parsed !== 'object') return base;

  base.turns = Number.isFinite(parsed.turns) ? parsed.turns : 0;
  base.feedbackCount = Number.isFinite(parsed.feedbackCount) ? parsed.feedbackCount : 0;

  if (parsed.relationship && typeof parsed.relationship === 'object') {
    base.relationship.trust = clamp(
      Number.isFinite(Number(parsed.relationship.trust)) ? Number(parsed.relationship.trust) : 55,
      0,
      100
    );
    base.relationship.warmth = clamp(
      Number.isFinite(Number(parsed.relationship.warmth)) ? Number(parsed.relationship.warmth) : 50,
      0,
      100
    );
  }

  if (parsed.userProfile && typeof parsed.userProfile === 'object') {
    const up = parsed.userProfile;
    base.userProfile.character = 'Lucia';
    base.userProfile.name = 'Lucia';
    if (typeof up.alias === 'string' && up.alias.trim()) {
      base.userProfile.alias = up.alias.trim();
    } else if (
      typeof up.name === 'string' &&
      up.name.trim() &&
      !/^(lucia|lu)$/i.test(up.name.trim())
    ) {
      base.userProfile.alias = up.name.trim();
    }
    base.userProfile.likes = Array.isArray(up.likes) ? up.likes.slice(-MAX_LIST_ITEMS) : [];
    base.userProfile.dislikes = Array.isArray(up.dislikes) ? up.dislikes.slice(-MAX_LIST_ITEMS) : [];
    base.userProfile.facts = Array.isArray(up.facts) ? up.facts.slice(-MAX_LIST_ITEMS) : [];
    base.userProfile.topics = up.topics && typeof up.topics === 'object' ? { ...up.topics } : {};
    base.userProfile.customTriggers = Array.isArray(up.customTriggers) ? up.customTriggers.slice(-MAX_TRIGGERS) : [];
  }

  if (parsed.bandit && typeof parsed.bandit === 'object') {
    for (const [intent, arms] of Object.entries(parsed.bandit)) {
      if (!arms || typeof arms !== 'object') continue;
      if (!base.bandit[intent]) base.bandit[intent] = {};
      for (const [style, arm] of Object.entries(arms)) {
        if (!STYLES.includes(style) || !arm || typeof arm !== 'object') continue;
        base.bandit[intent][style] = {
          pulls: Math.max(0.5, Number(arm.pulls) || 1),
          rewardSum: Number(arm.rewardSum) || 0,
        };
      }
    }
  }

  if (parsed.globalStyleBias && typeof parsed.globalStyleBias === 'object') {
    for (const style of STYLES) {
      if (Number.isFinite(parsed.globalStyleBias[style])) {
        base.globalStyleBias[style] = clamp(parsed.globalStyleBias[style], -0.8, 1.2);
      }
    }
  }

  if (parsed.learnedTokens && typeof parsed.learnedTokens === 'object') {
    base.learnedTokens = { ...parsed.learnedTokens };
  }

  if (parsed.phraseScores && typeof parsed.phraseScores === 'object') {
    base.phraseScores = { ...parsed.phraseScores };
  }

  if (parsed.llmConfig && typeof parsed.llmConfig === 'object') {
    const provider = ['none', 'openai', 'gemini'].includes(parsed.llmConfig.provider)
      ? parsed.llmConfig.provider
      : 'none';
    base.llmConfig = {
      provider,
      apiKey: typeof parsed.llmConfig.apiKey === 'string' ? parsed.llmConfig.apiKey.trim() : '',
      model: typeof parsed.llmConfig.model === 'string' ? parsed.llmConfig.model.trim() : '',
    };
  }

  return base;
}

function readStoredEnvelope() {
  const ls = getStorage();
  if (!ls) return null;
  const raw = ls.getItem(ENCRYPTED_STORAGE_KEY);
  if (!raw) return null;
  try {
    return safeJsonParse(raw);
  } catch {
    return { corrupt: true };
  }
}

function writeRawEnvelope(envelope) {
  const ls = getStorage();
  if (!ls) return;
  try {
    ls.setItem(ENCRYPTED_STORAGE_KEY, JSON.stringify(envelope));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

/**
 * Loads the AES-256-GCM encrypted brain vault, auto-migrating any legacy plaintext storage.
 */
export async function initEncryptedBrain() {
  const ls = getStorage();
  const envelope = readStoredEnvelope();

  if (envelope) {
    if (envelope.corrupt) {
      logSecurityEvent('tamper_detected', 'Corrupt encrypted vault JSON reset');
      const fresh = createDefaultBrain();
      setVaultState('device', false);
      cachedEnvelopeMeta = { mode: 'device', saltBytes: null, iter: null };
      await persistEncryptedBrain(fresh);
      return { brain: fresh, locked: false, tampered: true };
    }

    if (envelope.mode === 'passphrase') {
      cachedEnvelopeMeta = { mode: 'passphrase', saltBytes: envelope.salt || null, iter: envelope.iter || null };
      setVaultState('passphrase', true);
      logSecurityEvent('vault_locked', 'Passphrase vault requires unlock');
      return { brain: createDefaultBrain(), locked: true, tampered: false };
    }

    const res = await decryptVault(envelope);
    if (res.ok) {
      setVaultState('device', false);
      cachedEnvelopeMeta = { mode: 'device', saltBytes: null, iter: null };
      const brain = mergeWithDefaults(res.data);
      inMemoryFallback = JSON.stringify(brain);
      return { brain, locked: false, tampered: false };
    }

    // Tampered or key mismatch — isolate cleanly
    const fresh = createDefaultBrain();
    setVaultState('device', false);
    cachedEnvelopeMeta = { mode: 'device', saltBytes: null, iter: null };
    return { brain: fresh, locked: false, tampered: true };
  }

  // Migrate legacy plaintext v1 storage if present, then overwrite & remove plaintext
  if (ls) {
    const legacyRaw = ls.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      try {
        const parsed = safeJsonParse(legacyRaw);
        const migrated = mergeWithDefaults(parsed);
        setVaultState('device', false);
        cachedEnvelopeMeta = { mode: 'device', saltBytes: null, iter: null };
        await persistEncryptedBrain(migrated);
        await panicShredStorage([LEGACY_STORAGE_KEY]);
        // Ensure device vault state stayed active after shredding legacy key only
        setVaultState('device', false);
        await persistEncryptedBrain(migrated);
        logSecurityEvent('vault_migrated', 'Migrated legacy plaintext storage to AES-256-GCM');
        return { brain: migrated, locked: false, tampered: false };
      } catch {
        ls.removeItem(LEGACY_STORAGE_KEY);
      }
    }
  }

  const fresh = createDefaultBrain();
  setVaultState('device', false);
  cachedEnvelopeMeta = { mode: 'device', saltBytes: null, iter: null };
  await persistEncryptedBrain(fresh);
  logSecurityEvent('vault_init', 'Initialized AES-256-GCM device vault');
  return { brain: fresh, locked: false, tampered: false };
}

/**
 * Encrypts and persists the brain to localStorage (never writes plaintext JSON).
 */
export function persistEncryptedBrain(brain) {
  pruneLearnedData(brain);
  inMemoryFallback = JSON.stringify(brain);

  const meta = getActiveVaultMeta();
  if (meta.mode === 'passphrase' && meta.locked) {
    return persistChain;
  }

  if (touchVaultActivity()) {
    return persistChain;
  }

  persistChain = persistChain
    .then(async () => {
      const ls = getStorage();
      if (!ls) return;
      const curMeta = getActiveVaultMeta();
      if (curMeta.mode === 'passphrase' && !curMeta.locked && curMeta.hasActivePassphraseKey) {
        const prevEnv = readStoredEnvelope();
        const saltStr = prevEnv?.salt || cachedEnvelopeMeta.saltBytes;
        const envelope = await encryptVault(brain, null, { mode: 'passphrase' });
        if (saltStr) envelope.salt = saltStr;
        if (prevEnv?.iter || cachedEnvelopeMeta.iter) {
          envelope.iter = prevEnv?.iter || cachedEnvelopeMeta.iter;
        }
        writeRawEnvelope(envelope);
      } else if (curMeta.mode === 'device') {
        const envelope = await encryptVault(brain, null, { mode: 'device' });
        writeRawEnvelope(envelope);
      }
    })
    .catch(() => {
      // Fail closed without leaking plaintext
    });

  return persistChain;
}

export async function enableVaultPassphrase(passphrase, brain) {
  pruneLearnedData(brain);
  const envelope = await createPassphraseEnvelope(brain, passphrase);
  cachedEnvelopeMeta = {
    mode: 'passphrase',
    saltBytes: envelope.salt || null,
    iter: envelope.iter || null,
  };
  writeRawEnvelope(envelope);
  return getBrainSnapshot(brain);
}

export async function unlockBrainVault(passphrase) {
  const envelope = readStoredEnvelope();
  if (!envelope || envelope.mode !== 'passphrase') {
    return { ok: false, reason: 'not_passphrase_vault' };
  }
  const res = await unlockEnvelopeWithPassphrase(envelope, passphrase);
  if (!res.ok) return res;
  const brain = mergeWithDefaults(res.data);
  inMemoryFallback = JSON.stringify(brain);
  return { ok: true, brain };
}

export function lockBrainVault() {
  lockActivePassphraseVault();
  inMemoryFallback = null;
}

export async function disableVaultPassphrase(brain) {
  setVaultState('device', false);
  cachedEnvelopeMeta = { mode: 'device', saltBytes: null, iter: null };
  await persistEncryptedBrain(brain);
  logSecurityEvent('vault_unlocked', 'Switched back to device AES-256-GCM key');
  return getBrainSnapshot(brain);
}

export function loadBrain() {
  if (inMemoryFallback) {
    try {
      return mergeWithDefaults(safeJsonParse(inMemoryFallback));
    } catch {
      return createDefaultBrain();
    }
  }
  return createDefaultBrain();
}

export function saveBrain(brain) {
  void persistEncryptedBrain(brain);
}

export function resetBrain() {
  const fresh = createDefaultBrain();
  inMemoryFallback = JSON.stringify(fresh);
  if (getActiveVaultMeta().mode === 'device') {
    void persistEncryptedBrain(fresh);
  }
  return fresh;
}

export async function shredAllMemory() {
  await panicShredStorage([ENCRYPTED_STORAGE_KEY, LEGACY_STORAGE_KEY]);
  const fresh = createDefaultBrain();
  inMemoryFallback = JSON.stringify(fresh);
  cachedEnvelopeMeta = { mode: 'device', saltBytes: null, iter: null };
  await persistEncryptedBrain(fresh);
  return fresh;
}

function pruneLearnedData(brain) {
  const topicEntries = Object.entries(brain.userProfile.topics || {});
  if (topicEntries.length > MAX_TOPICS) {
    topicEntries.sort((a, b) => b[1] - a[1]);
    brain.userProfile.topics = Object.fromEntries(topicEntries.slice(0, MAX_TOPICS));
  }

  const tokenEntries = Object.entries(brain.learnedTokens || {});
  if (tokenEntries.length > MAX_LEARNED_TOKENS) {
    tokenEntries.sort((a, b) => {
      const magA = Object.values(a[1] || {}).reduce((s, v) => s + Math.abs(v), 0);
      const magB = Object.values(b[1] || {}).reduce((s, v) => s + Math.abs(v), 0);
      return magB - magA;
    });
    brain.learnedTokens = Object.fromEntries(tokenEntries.slice(0, MAX_LEARNED_TOKENS));
  }

  const phraseEntries = Object.entries(brain.phraseScores || {});
  if (phraseEntries.length > MAX_PHRASE_SCORES) {
    phraseEntries.sort((a, b) => (b[1].lastUsedTurn || 0) - (a[1].lastUsedTurn || 0));
    brain.phraseScores = Object.fromEntries(phraseEntries.slice(0, MAX_PHRASE_SCORES));
  }
}

function ensureIntentBandit(brain, intent) {
  if (!brain.bandit[intent]) {
    brain.bandit[intent] = {};
  }
  for (const style of STYLES) {
    if (!brain.bandit[intent][style]) {
      const prior = INITIAL_PRIORS[intent]?.[style] ?? INITIAL_PRIORS.general[style] ?? 0.35;
      brain.bandit[intent][style] = {
        pulls: 2,
        rewardSum: Number((prior * 2).toFixed(3)),
      };
    }
  }
  return brain.bandit[intent];
}

export function selectStyle(brain, intent, availableStyles, explorationRate = 0.32) {
  const pool = availableStyles.filter((s) => STYLES.includes(s));
  if (pool.length === 0) return 'deadpan_minimal';
  if (pool.length === 1) return pool[0];

  const arms = ensureIntentBandit(brain, intent);
  const totalPulls = pool.reduce((sum, s) => sum + (arms[s]?.pulls || 1), 0);

  const scored = pool.map((style) => {
    const arm = arms[style] || { pulls: 1, rewardSum: 0.3 };
    const mean = arm.rewardSum / Math.max(0.5, arm.pulls);
    const ucb = explorationRate * Math.sqrt(Math.log(totalPulls + 1) / Math.max(0.5, arm.pulls));
    const globalBias = (brain.globalStyleBias[style] || 0) * 0.55;
    const trustBonus = style === 'real_talk' ? (brain.relationship.trust - 55) * 0.004 : 0;
    return {
      style,
      value: mean + ucb + globalBias + trustBonus,
    };
  });

  const temperature = 0.34;
  const maxVal = Math.max(...scored.map((s) => s.value));
  const exps = scored.map((s) => Math.exp((s.value - maxVal) / temperature));
  const sumExps = exps.reduce((a, b) => a + b, 0);

  let r = Math.random() * sumExps;
  for (let i = 0; i < scored.length; i += 1) {
    r -= exps[i];
    if (r <= 0) return scored[i].style;
  }
  return scored[0].style;
}

export function updateBanditReward(
  brain,
  intent,
  style,
  reward,
  tokens = [],
  phraseKey = '',
  isAdjustment = false
) {
  if (!STYLES.includes(style)) return;

  const arms = ensureIntentBandit(brain, intent);
  if (!isAdjustment) {
    arms[style].pulls = Number((arms[style].pulls + 1).toFixed(3));
  }
  arms[style].rewardSum = Number((arms[style].rewardSum + reward).toFixed(3));

  const lr = 0.14;
  brain.globalStyleBias[style] = Number(
    clamp((brain.globalStyleBias[style] || 0) + reward * lr, -0.8, 1.2).toFixed(3)
  );

  if (Array.isArray(tokens) && tokens.length > 0) {
    const tokenDelta = reward * 0.25;
    for (const token of tokens.slice(0, 8)) {
      if (!token || token.length < 3) continue;
      if (!brain.learnedTokens[token]) brain.learnedTokens[token] = {};
      const next = (brain.learnedTokens[token][intent] || 0) + tokenDelta;
      brain.learnedTokens[token][intent] = Number(clamp(next, -2.5, 3.0).toFixed(3));
    }
  }

  if (phraseKey) {
    const entry = brain.phraseScores[phraseKey] || { score: 0, lastUsedTurn: brain.turns };
    entry.score = Number(clamp(entry.score + reward * 0.6, -3, 3).toFixed(3));
    entry.lastUsedTurn = brain.turns;
    brain.phraseScores[phraseKey] = entry;
  }

  if (!isAdjustment) {
    brain.feedbackCount += 1;
  }
  saveBrain(brain);
}

function addUniqueCaseInsensitive(list, value, maxLen) {
  const clean = String(value || '').trim();
  if (!clean) return false;
  const lower = clean.toLowerCase();
  if (list.some((item) => item.toLowerCase() === lower)) return false;
  list.push(clean);
  if (list.length > maxLen) {
    list.splice(0, list.length - maxLen);
  }
  return true;
}

export function integrateFacts(brain, extracted, keySubject) {
  const learned = [];
  const profile = brain.userProfile;

  // Player is canonically Lucia ("Lu"); custom nicknames become alias
  if (extracted?.name) {
    if (/^(lucia|lu)$/i.test(extracted.name)) {
      profile.name = 'Lucia';
    } else if (extracted.name !== profile.alias) {
      profile.alias = extracted.name;
      learned.push(`Alias: ${extracted.name}`);
    }
  }

  if (Array.isArray(extracted?.likes)) {
    for (const like of extracted.likes) {
      if (addUniqueCaseInsensitive(profile.likes, like, MAX_LIST_ITEMS)) {
        learned.push(`Likes: ${like}`);
      }
      profile.dislikes = profile.dislikes.filter((d) => d.toLowerCase() !== like.toLowerCase());
    }
  }

  if (Array.isArray(extracted?.dislikes)) {
    for (const dislike of extracted.dislikes) {
      if (addUniqueCaseInsensitive(profile.dislikes, dislike, MAX_LIST_ITEMS)) {
        learned.push(`Dislikes: ${dislike}`);
      }
      profile.likes = profile.likes.filter((l) => l.toLowerCase() !== dislike.toLowerCase());
    }
  }

  if (Array.isArray(extracted?.facts)) {
    for (const fact of extracted.facts) {
      if (addUniqueCaseInsensitive(profile.facts, fact, MAX_LIST_ITEMS)) {
        learned.push(fact);
      }
    }
  }

  if (extracted?.customTrigger) {
    const { trigger, reply } = extracted.customTrigger;
    const existingIdx = profile.customTriggers.findIndex((t) => t.trigger === trigger);
    if (existingIdx >= 0) {
      profile.customTriggers[existingIdx].reply = reply;
    } else {
      profile.customTriggers.push({ trigger, reply });
      if (profile.customTriggers.length > MAX_TRIGGERS) {
        profile.customTriggers.shift();
      }
    }
    learned.push(`Rule: "${trigger}"`);
  }

  if (keySubject && keySubject.length >= 3) {
    profile.topics[keySubject] = (profile.topics[keySubject] || 0) + 1;
  }

  return learned;
}

export function updateRelationship(brain, analysis) {
  let trustDelta = 0.5;
  let warmthDelta = 0.4;

  if (analysis.intent === 'romance_affection' || analysis.intent === 'gratitude_praise') {
    trustDelta += 2.2;
    warmthDelta += 3.0;
  } else if (analysis.intent === 'personal_intro' || analysis.intent === 'personal_preference' || analysis.intent === 'grief_loss') {
    trustDelta += 1.6;
    warmthDelta += 1.5;
  } else if (analysis.intent === 'apology') {
    trustDelta += 1.5;
    warmthDelta += 2.0;
  } else if (analysis.intent === 'threat_hostility') {
    trustDelta -= 2.5;
    warmthDelta -= 3.5;
  } else if (analysis.sentiment > 0.35) {
    warmthDelta += 1.0;
  } else if (analysis.sentiment < -0.35 && analysis.intent !== 'complaint_vent') {
    warmthDelta -= 0.5;
  }

  brain.relationship.trust = Number(clamp(brain.relationship.trust + trustDelta, 0, 100).toFixed(1));
  brain.relationship.warmth = Number(clamp(brain.relationship.warmth + warmthDelta, 0, 100).toFixed(1));
}

export function getNormalizedStyleWeights(brain) {
  const raw = STYLES.map((style) => {
    const bias = brain.globalStyleBias[style] ?? 0;
    return Math.exp(bias * 1.45);
  });
  const total = raw.reduce((a, b) => a + b, 0) || 1;
  const weights = {};
  STYLES.forEach((style, idx) => {
    weights[style] = Math.round((raw[idx] / total) * 100);
  });
  return weights;
}

export function getBrainSnapshot(brain) {
  const up = brain.userProfile;
  const factCount =
    (up.alias ? 1 : 0) +
    up.likes.length +
    up.dislikes.length +
    up.facts.length +
    up.customTriggers.length;

  return {
    turns: brain.turns,
    feedbackCount: brain.feedbackCount,
    trust: Math.round(brain.relationship.trust),
    warmth: Math.round(brain.relationship.warmth),
    factCount,
    learnedTokenCount: Object.keys(brain.learnedTokens || {}).length,
    userProfile: {
      character: 'Lucia',
      name: 'Lucia',
      alias: up.alias,
      likes: [...up.likes],
      dislikes: [...up.dislikes],
      facts: [...up.facts],
      topTopics: Object.entries(up.topics || {})
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([topic, count]) => ({ topic, count })),
      customTriggers: up.customTriggers.map((t) => ({ ...t })),
    },
    styleWeights: getNormalizedStyleWeights(brain),
    llmConfig: {
      provider: brain.llmConfig.provider,
      model: brain.llmConfig.model,
      hasKey: Boolean(brain.llmConfig.apiKey),
    },
    vault: getActiveVaultMeta(),
  };
}

export function updateLlmConfig(brain, config = {}) {
  const provider = ['none', 'openai', 'gemini'].includes(config.provider) ? config.provider : 'none';
  brain.llmConfig.provider = provider;
  if (typeof config.apiKey === 'string') {
    const trimmed = config.apiKey.trim();
    if (trimmed.length > 0 || provider === 'none') {
      brain.llmConfig.apiKey = trimmed;
    }
  }
  if (typeof config.model === 'string') {
    brain.llmConfig.model = config.model.trim();
  }
  saveBrain(brain);
  return getBrainSnapshot(brain);
}
