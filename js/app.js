import {
  STYLE_LABELS,
  generateJasonReply,
  recordTurnFeedback,
  getBrainSnapshot,
  resetBrain,
  updateLlmConfig,
} from './jason-engine.js';

const messagesEl = document.getElementById('messages');
const formEl = document.getElementById('chat-form');
const inputEl = document.getElementById('message-input');
const clearBtn = document.getElementById('clear-btn');
const brainBtn = document.getElementById('brain-btn');
const brainModal = document.getElementById('brain-modal');
const closeBrainBtn = document.getElementById('close-brain-btn');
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
    path.setAttribute('d', 'M7 10v12M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z');
  } else {
    path.setAttribute('d', 'M17 14V2M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z');
  }
  svg.appendChild(path);
  return svg;
}

function appendUserMessage(text) {
  const bubble = document.createElement('div');
  bubble.className = 'msg msg-user';

  const body = document.createElement('p');
  body.className = 'msg-body';
  body.textContent = text;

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
  if (meta?.implicitAdapted) {
    note.textContent = 'Adapted';
  } else if (meta?.learnedItems?.length > 0) {
    note.textContent = 'Remembered';
  }
  labelWrap.appendChild(note);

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
    if (delta === 0 || !meta?.turnId) return;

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

  head.appendChild(labelWrap);
  head.appendChild(actions);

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
  if (messagesEl.hidden) {
    messagesEl.hidden = false;
  }
  if (clearBtn.hidden) {
    clearBtn.hidden = false;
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

    if (brainModal.open) {
      renderBrainModal();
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
  let hasItems = false;

  if (up.name) {
    addFactChip(`Name: ${up.name}`);
    hasItems = true;
  }
  for (const like of up.likes) {
    addFactChip(`Likes: ${like}`);
    hasItems = true;
  }
  for (const dislike of up.dislikes) {
    addFactChip(`Dislikes: ${dislike}`);
    hasItems = true;
  }
  for (const fact of up.facts) {
    addFactChip(fact);
    hasItems = true;
  }
  for (const rule of up.customTriggers) {
    addFactChip(`"${rule.trigger}" → "${rule.reply}"`);
    hasItems = true;
  }

  if (!hasItems) {
    const empty = document.createElement('p');
    empty.className = 'fact-empty';
    empty.textContent = 'Nothing yet. Tell Jason your name, what you like, or "When I say X, say Y".';
    brainFactsEl.appendChild(empty);
  }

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
    ? 'Key saved locally (leave blank to keep)'
    : 'Optional — stays in your browser';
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

clearBtn.addEventListener('click', () => {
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
});

brainBtn.addEventListener('click', () => {
  llmStatusEl.textContent = '';
  renderBrainModal();
  brainModal.showModal();
});

closeBrainBtn.addEventListener('click', () => {
  brainModal.close();
});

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
  llmStatusEl.textContent = 'Saved.';
});

resetBrainBtn.addEventListener('click', () => {
  resetBrain();
  llmKeyEl.value = '';
  llmStatusEl.textContent = '';
  renderBrainModal();
});
