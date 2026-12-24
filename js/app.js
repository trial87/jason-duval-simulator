import { getJasonReply } from './jason-engine.js';

const messagesEl = document.getElementById('messages');
const formEl = document.getElementById('chat-form');
const inputEl = document.getElementById('message-input');
const clearBtn = document.getElementById('clear-btn');

const jasonHistory = [];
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

function createJasonBubble(text) {
  const bubble = document.createElement('div');
  bubble.className = 'msg msg-jason';

  const label = document.createElement('span');
  label.className = 'msg-label';
  label.textContent = 'JASON';

  const body = document.createElement('p');
  body.className = isEmojiOnly(text) ? 'msg-body is-emoji' : 'msg-body';
  body.textContent = text;

  bubble.appendChild(label);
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

    await wait(220);
    if (epoch !== sessionEpoch) return;

    const typingBubble = createTypingBubble();
    messagesEl.appendChild(typingBubble);
    scrollToBottom();

    const reply = getJasonReply(userText, jasonHistory);
    await wait(reply.delayMs);

    if (epoch !== sessionEpoch) {
      typingBubble.remove();
      return;
    }

    jasonHistory.push(reply.text);
    typingBubble.replaceWith(createJasonBubble(reply.text));
    scrollToBottom();
  });
}

formEl.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = inputEl.value.trim();
  if (!text) return;

  revealConversationChrome();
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

  jasonHistory.length = 0;
  messagesEl.replaceChildren();
  messagesEl.hidden = true;
  clearBtn.hidden = true;
  inputEl.value = '';
  inputEl.focus();
});
