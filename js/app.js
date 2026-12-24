import {
  STYLE_LABELS,
  initEngine,
  generateJasonReply,
  recordTurnFeedback,
  getBrainSnapshot,
  getSecurityOverview,
  setVaultPassphrase,
  unlockVault,
  lockVault,
  clearVaultPassphrase,
  resetBrain,
  shredEverything,
  updateLlmConfig,
} from './jason-engine.js';

const messagesEl = document.getElementById('messages');
const formEl = document.getElementById('chat-form');
const inputEl = document.getElementById('message-input');
const clearBtn = document.getElementById('clear-btn');
const brainBtn = document.getElementById('brain-btn');
const securityBtn = document.getElementById('security-btn');
const brainModal = document.getElementById('brain-modal');
const brainModalTitle = document.getElementById('brain-modal-title');
const closeBrainBtn = document.getElementById('close-brain-btn');
const tabMemoryBtn = document.getElementById('tab-memory');
const tabSecurityBtn = document.getElementById('tab-security');
const panelMemory = document.getElementById('panel-memory');
const panelSecurity = document.getElementById('panel-security');
const resetBrainBtn = document.getElementById('reset-brain-btn');
const statTurnsEl = document.getElementById('stat-turns');
const statTrustEl = document.getElementById('stat-trust');
const statFactsEl = document.getElementById('stat-facts');
const brainFactsEl = document.getElementById('brain-facts');
const brainStylesEl = document.getElementById('brain-styles');
const llmForm = document.getElementById('llm-form');
const llmProviderEl = document.getElementById('llm-provider');
const llmKeyEl = document.getElementById('llm-key');
const llmModelEl = document.getElementById('llm-model');
const llmStatusEl = document.getElementById('llm-status');
const securityStatusListEl = document.getElementById('security-status-list');
const securityLogEl = document.getElementById('security-log');
const vaultForm = document.getElementById('vault-form');
const vaultPassphraseEl = document.getElementById('vault-passphrase');
const vaultPrimaryBtn = document.getElementById('vault-primary-btn');
const vaultLockBtn = document.getElementById('vault-lock-btn');
const vaultRemoveBtn = document.getElementById('vault-remove-btn');
const vaultFeedbackEl = document.getElementById('vault-feedback');
const shredBtn = document.getElementById('shred-btn');

const sessionTurns = [];
const pendingTimers = new Set();
let queueChain = Promise.resolve();
let sessionEpoch = 0;

function isEmojiOnly(text) {
  const stripped = text.trim();
  if (!stripped) return false;
  return /^(?:\p{Extended_Pictographic}|\uFE0F|\u200D)+$/u.test(stripped);
}

function scrollToBottom() {
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function createThumbSvg(direction) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '13');
  svg.setAttribute('height', '13');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  if (direction === 'up') {
    path.setAttribute(
      'd',
      'M7 10v12M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z'
    );
  } else {
    path.setAttribute(
      'd',
      'M17 14V2M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z'
    );
  }
  svg.appendChild(path);
  return svg;
}

function appendUserMessage(text) {
  const bubble = document.createElement('div');
  bubble.className = 'msg msg-user';

  const label = document.createElement('span');
  label.className = 'msg-label';
  label.textContent = 'LUCIA';

  const body = document.createElement('p');
  body.className = 'msg-body';
  body.textContent = text;

  bubble.appendChild(label);
  bubble.appendChild(body);
  messagesEl.appendChild(bubble);
  scrollToBottom();
}

function createTypingBubble() {
  const bubble = document.createElement('div');
  bubble.className = 'msg msg-jason';
  bubble.setAttribute('aria-label', 'Jason is typing');

  const label = document.createElement('span');
  label.className = 'msg-label';
  label.textContent = 'JASON';

  const dots = document.createElement('div');
  dots.className = 'typing-dots';
  for (let i = 0; i < 3; i += 1) {
    dots.appendChild(document.createElement('span'));
  }

  bubble.appendChild(label);
  bubble.appendChild(dots);
  return bubble;
}

function createJasonBubble(text, meta) {
  const bubble = document.createElement('div');
  bubble.className = 'msg msg-jason';

  const head = document.createElement('div');
  head.className = 'msg-head';

  const labelWrap = document.createElement('div');
  labelWrap.className = 'msg-label-wrap';

  const label = document.createElement('span');
  label.className = 'msg-label';
  label.textContent = 'JASON';
  labelWrap.appendChild(label);

  const note = document.createElement('span');
  note.className = 'learned-note';
  if (meta?.securityAction === 'threat_blocked') {
    note.textContent = 'Blocked';
    note.classList.add('is-security');
  } else if (meta?.securityAction === 'rate_limited') {
    note.textContent = 'Throttled';
    note.classList.add('is-security');
  } else if (meta?.implicitAdapted) {
    note.textContent = 'Adapted';
  } else if (meta?.learnedItems?.length > 0) {
    note.textContent = 'Remembered';
  }
  labelWrap.appendChild(note);

  head.appendChild(labelWrap);

  if (meta?.turnId) {
    const actions = document.createElement('div');
    actions.className = 'feedback-actions';

    let currentVote = 0;
    const upBtn = document.createElement('button');
    upBtn.type = 'button';
    upBtn.className = 'fb-btn';
    upBtn.dataset.vote = 'up';
    upBtn.setAttribute('aria-label', 'Good response');
    upBtn.title = 'Good response (teaches Jason)';
    upBtn.appendChild(createThumbSvg('up'));

    const downBtn = document.createElement('button');
    downBtn.type = 'button';
    downBtn.className = 'fb-btn';
    downBtn.dataset.vote = 'down';
    downBtn.setAttribute('aria-label', 'Off response');
    downBtn.title = 'Off response (adjusts Jason)';
    downBtn.appendChild(createThumbSvg('down'));

    const applyVote = (targetVote) => {
      const nextVote = currentVote === targetVote ? 0 : targetVote;
      const delta = nextVote - currentVote;
      if (delta === 0) return;

      const result = recordTurnFeedback(meta.turnId, delta);
      if (!result.ok) return;

      currentVote = nextVote;
      upBtn.classList.toggle('is-active', currentVote === 1);
      downBtn.classList.toggle('is-active', currentVote === -1);
      upBtn.setAttribute('aria-pressed', String(currentVote === 1));
      downBtn.setAttribute('aria-pressed', String(currentVote === -1));

      if (currentVote !== 0) {
        note.textContent = 'Adapted';
      } else if (meta?.learnedItems?.length > 0) {
        note.textContent = 'Remembered';
      } else {
        note.textContent = '';
      }

      if (brainModal.open) {
        renderBrainModal();
      }
    };

    upBtn.setAttribute('aria-pressed', 'false');
    downBtn.setAttribute('aria-pressed', 'false');
    upBtn.addEventListener('click', () => applyVote(1));
    downBtn.addEventListener('click', () => applyVote(-1));

    actions.appendChild(upBtn);
    actions.appendChild(downBtn);
    head.appendChild(actions);
  }

  const body = document.createElement('p');
  body.className = isEmojiOnly(text) ? 'msg-body is-emoji' : 'msg-body';
  body.textContent = text;

  bubble.appendChild(head);
  bubble.appendChild(body);
  return bubble;
}

function wait(ms) {
  return new Promise((resolve) => {
    const id = window.setTimeout(() => {
      pendingTimers.delete(id);
      resolve();
    }, ms);
    pendingTimers.add(id);
  });
}

function revealConversationChrome() {
  if (messagesEl.hidden) messagesEl.hidden = false;
  if (clearBtn.hidden) clearBtn.hidden = false;
}

function updateSecurityLinkLabel() {
  const sec = getSecurityOverview();
  if (sec.vaultLocked) {
    securityBtn.textContent = 'Vault Locked';
    securityBtn.classList.add('is-locked');
  } else {
    securityBtn.textContent = 'Security';
    securityBtn.classList.remove('is-locked');
  }
}

function scheduleJasonReply(userText, epoch) {
  queueChain = queueChain.then(async () => {
    if (epoch !== sessionEpoch) return;

    await wait(200);
    if (epoch !== sessionEpoch) return;

    const typingBubble = createTypingBubble();
    messagesEl.appendChild(typingBubble);
    scrollToBottom();

    const startMs = Date.now();
    const reply = await generateJasonReply(userText, sessionTurns);
    const elapsed = Date.now() - startMs;
    const remaining = Math.max(0, (reply.delayMs || 0) - elapsed);
    if (remaining > 0) {
      await wait(remaining);
    }

    if (epoch !== sessionEpoch) {
      typingBubble.remove();
      return;
    }

    sessionTurns.push({ role: 'jason', text: reply.text, meta: reply.meta });
    typingBubble.replaceWith(createJasonBubble(reply.text, reply.meta));
    scrollToBottom();

    updateSecurityLinkLabel();
    if (brainModal.open) {
      renderBrainModal();
      renderSecurityPanel();
    }
  });
}

function addFactChip(text) {
  const chip = document.createElement('span');
  chip.className = 'fact-chip';
  chip.textContent = text;
  brainFactsEl.appendChild(chip);
}

function renderBrainModal() {
  const snap = getBrainSnapshot();
  statTurnsEl.textContent = String(snap.turns);
  statTrustEl.textContent = `${snap.trust}`;
  statFactsEl.textContent = String(snap.factCount);

  brainFactsEl.replaceChildren();
  const up = snap.userProfile;

  addFactChip('Partner: Lucia Caminos');
  if (up.alias) addFactChip(`Alias: ${up.alias}`);
  for (const like of up.likes) addFactChip(`Likes: ${like}`);
  for (const dislike of up.dislikes) addFactChip(`Dislikes: ${dislike}`);
  for (const fact of up.facts) addFactChip(fact);
  for (const rule of up.customTriggers) addFactChip(`"${rule.trigger}" → "${rule.reply}"`);

  brainStylesEl.replaceChildren();
  for (const [styleKey, label] of Object.entries(STYLE_LABELS)) {
    const pct = snap.styleWeights[styleKey] ?? 0;

    const row = document.createElement('div');
    row.className = 'style-row';

    const nameEl = document.createElement('span');
    nameEl.className = 'style-name';
    nameEl.textContent = label;

    const track = document.createElement('div');
    track.className = 'style-track';

    const fill = document.createElement('div');
    fill.className = 'style-fill';
    fill.style.width = `${pct}%`;
    track.appendChild(fill);

    const pctEl = document.createElement('span');
    pctEl.className = 'style-pct';
    pctEl.textContent = `${pct}%`;

    row.appendChild(nameEl);
    row.appendChild(track);
    row.appendChild(pctEl);
    brainStylesEl.appendChild(row);
  }

  llmProviderEl.value = snap.llmConfig.provider;
  llmModelEl.value = snap.llmConfig.model;
  llmKeyEl.placeholder = snap.llmConfig.hasKey
    ? 'Key encrypted locally (leave blank to keep)'
    : 'Optional — encrypted locally';
}

function addSecurityRow(labelText, badgeText, warn = false) {
  const row = document.createElement('div');
  row.className = 'sec-row';

  const label = document.createElement('span');
  label.className = 'sec-label';
  label.textContent = labelText;

  const badge = document.createElement('span');
  badge.className = warn ? 'sec-badge is-warn' : 'sec-badge';
  badge.textContent = badgeText;

  row.appendChild(label);
  row.appendChild(badge);
  securityStatusListEl.appendChild(row);
}

function renderSecurityPanel() {
  const sec = getSecurityOverview();
  securityStatusListEl.replaceChildren();

  addSecurityRow(
    'Vault Encryption',
    sec.vaultLocked ? 'LOCKED · AES-256-GCM' : `Active · ${sec.encryption}`,
    sec.vaultLocked
  );
  addSecurityRow('CSP & XSS Guard', 'Strict · 0 innerHTML');
  addSecurityRow(
    'Injection Shield',
    sec.threatsBlocked > 0 ? `${sec.threatsBlocked} blocked` : 'Active',
    sec.threatsBlocked > 0
  );
  addSecurityRow('Rate Limiter', `${sec.rateLimitSpec} (${sec.rateLimitHits} hits)`, sec.rateLimitHits > 0);
  addSecurityRow(
    'Frame Guard',
    sec.frameBlocked ? 'Embedded · Blocked' : 'Verified',
    sec.frameBlocked
  );
  if (sec.tamperAlerts > 0) {
    addSecurityRow('Tamper Alerts', `${sec.tamperAlerts} detected`, true);
  }

  if (sec.vaultMode === 'passphrase' && sec.vaultLocked) {
    vaultPrimaryBtn.textContent = 'Unlock Vault';
    vaultLockBtn.hidden = true;
    vaultRemoveBtn.hidden = true;
    vaultPassphraseEl.placeholder = 'Enter passphrase to unlock';
  } else if (sec.vaultMode === 'passphrase') {
    vaultPrimaryBtn.textContent = 'Rotate Passphrase';
    vaultLockBtn.hidden = false;
    vaultRemoveBtn.hidden = false;
    vaultPassphraseEl.placeholder = 'New passphrase (min 6 chars)';
  } else {
    vaultPrimaryBtn.textContent = 'Enable Lock';
    vaultLockBtn.hidden = true;
    vaultRemoveBtn.hidden = true;
    vaultPassphraseEl.placeholder = 'Passphrase (min 6 chars)';
  }

  securityLogEl.replaceChildren();
  if (sec.recentEvents.length === 0) {
    const empty = document.createElement('div');
    empty.textContent = 'No events recorded yet.';
    securityLogEl.appendChild(empty);
  } else {
    for (const ev of sec.recentEvents.slice(0, 12)) {
      const item = document.createElement('div');
      item.className = 'sec-log-item';

      const typeEl = document.createElement('span');
      typeEl.className = 'sec-log-type';
      typeEl.textContent = ev.type;

      const detailEl = document.createElement('span');
      detailEl.textContent = ev.detail || ev.at;

      item.appendChild(typeEl);
      item.appendChild(detailEl);
      securityLogEl.appendChild(item);
    }
  }
  updateSecurityLinkLabel();
}

function selectModalTab(tab) {
  const isSecurity = tab === 'security';
  tabMemoryBtn.classList.toggle('is-active', !isSecurity);
  tabSecurityBtn.classList.toggle('is-active', isSecurity);
  tabMemoryBtn.setAttribute('aria-selected', String(!isSecurity));
  tabSecurityBtn.setAttribute('aria-selected', String(isSecurity));
  panelMemory.hidden = isSecurity;
  panelSecurity.hidden = !isSecurity;
  brainModalTitle.textContent = isSecurity ? 'Security Vault' : "Jason's Memory";

  if (isSecurity) {
    renderSecurityPanel();
  } else {
    renderBrainModal();
  }
}

function resetChatView() {
  sessionEpoch += 1;
  for (const id of pendingTimers) {
    window.clearTimeout(id);
  }
  pendingTimers.clear();
  queueChain = Promise.resolve();

  sessionTurns.length = 0;
  messagesEl.replaceChildren();
  messagesEl.hidden = true;
  clearBtn.hidden = true;
  inputEl.value = '';
  inputEl.focus();
}

formEl.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = inputEl.value.trim();
  if (!text) return;

  revealConversationChrome();
  sessionTurns.push({ role: 'user', text });
  appendUserMessage(text);
  inputEl.value = '';
  inputEl.focus();

  scheduleJasonReply(text, sessionEpoch);
});

clearBtn.addEventListener('click', resetChatView);

brainBtn.addEventListener('click', () => {
  llmStatusEl.textContent = '';
  selectModalTab('memory');
  brainModal.showModal();
});

securityBtn.addEventListener('click', () => {
  vaultFeedbackEl.textContent = 'Uses PBKDF2-SHA-256 (310,000 iterations) + 10m auto-lock.';
  selectModalTab('security');
  brainModal.showModal();
});

tabMemoryBtn.addEventListener('click', () => selectModalTab('memory'));
tabSecurityBtn.addEventListener('click', () => selectModalTab('security'));

closeBrainBtn.addEventListener('click', () => brainModal.close());

brainModal.addEventListener('click', (event) => {
  if (event.target === brainModal) {
    brainModal.close();
  }
});

llmForm.addEventListener('submit', (event) => {
  event.preventDefault();
  updateLlmConfig({
    provider: llmProviderEl.value,
    apiKey: llmKeyEl.value,
    model: llmModelEl.value,
  });
  llmKeyEl.value = '';
  renderBrainModal();
  llmStatusEl.textContent = 'Saved encrypted.';
});

resetBrainBtn.addEventListener('click', () => {
  resetBrain();
  llmKeyEl.value = '';
  llmStatusEl.textContent = '';
  renderBrainModal();
});

vaultForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const pass = vaultPassphraseEl.value;
  const sec = getSecurityOverview();
  if (!pass) return;

  if (sec.vaultMode === 'passphrase' && sec.vaultLocked) {
    const res = await unlockVault(pass);
    vaultPassphraseEl.value = '';
    if (res.ok) {
      vaultFeedbackEl.textContent = 'Vault unlocked.';
      renderBrainModal();
      renderSecurityPanel();
    } else {
      vaultFeedbackEl.textContent = 'Wrong passphrase or tampered vault.';
      renderSecurityPanel();
    }
    return;
  }

  if (pass.length < 6) {
    vaultFeedbackEl.textContent = 'Passphrase must be at least 6 characters.';
    return;
  }

  await setVaultPassphrase(pass);
  vaultPassphraseEl.value = '';
  vaultFeedbackEl.textContent = 'Passphrase lock enabled (PBKDF2 310k).';
  renderSecurityPanel();
});

vaultLockBtn.addEventListener('click', () => {
  lockVault();
  vaultFeedbackEl.textContent = 'Vault locked. Key wiped from memory.';
  renderBrainModal();
  renderSecurityPanel();
});

vaultRemoveBtn.addEventListener('click', async () => {
  await clearVaultPassphrase();
  vaultFeedbackEl.textContent = 'Switched back to device AES-256-GCM key.';
  renderSecurityPanel();
});

shredBtn.addEventListener('click', async () => {
  await shredEverything();
  resetChatView();
  llmKeyEl.value = '';
  llmStatusEl.textContent = '';
  vaultPassphraseEl.value = '';
  vaultFeedbackEl.textContent = 'Shredded all encrypted data and keystore.';
  renderBrainModal();
  renderSecurityPanel();
});

void initEngine().then((initRes) => {
  updateSecurityLinkLabel();
  if (initRes.locked) {
    selectModalTab('security');
    vaultFeedbackEl.textContent = 'Enter your passphrase to unlock saved memory.';
  }
});
