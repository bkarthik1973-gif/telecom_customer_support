const conversation = document.querySelector('#conversation');
const composer = document.querySelector('#composer');
const input = document.querySelector('#message-input');
const characterCount = document.querySelector('#character-count');

const replies = [
  { matches: ['network', 'signal', 'connection'], text: 'Try restarting your device and toggling Airplane Mode for about 10 seconds. If calls, texts, or mobile data are still affected, tell me which service and whether it happens in one location or everywhere.' },
  { matches: ['bill', 'billing', 'payment', 'charge', 'plan'], text: 'I cannot access account billing details here. You can check the current amount in your carrier app or online account. Which carrier and plan are you checking?' },
  { matches: ['data', 'internet', 'mobile'], text: 'Please check that mobile data is enabled, then toggle Airplane Mode for 10 seconds. If it still does not work, what device are you using and does the issue happen everywhere?' },
  { matches: ['sim', 'esim'], text: 'Check that your SIM or eSIM is enabled and seated correctly. Avoid removing it if you are unsure; your carrier can help verify activation. What device and carrier do you have?' }
];

function addMessage(text, type) {
  const message = document.createElement('div');
  message.className = `message ${type}-message`;
  message.innerHTML = type === 'user'
    ? `<div class="message-content"><span class="message-label">You</span><p>${escapeHtml(text)}</p></div>`
    : `<div class="avatar" aria-hidden="true">R</div><div class="message-content"><span class="message-label">Relay assistant</span><p>${text}</p><time>Just now</time></div>`;
  conversation.appendChild(message);
  message.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function getReply(text) {
  const normalized = text.toLowerCase();
  const match = replies.find((reply) => reply.matches.some((word) => normalized.includes(word)));
  return match ? match.text : 'I can help with mobile plans, billing, data usage, roaming, SIMs, devices, calls, texts, and network issues. What telecom problem are you trying to solve?';
}

function escapeHtml(text) {
  const element = document.createElement('div');
  element.textContent = text;
  return element.innerHTML;
}

function submitMessage(text) {
  const trimmed = text.trim();
  if (!trimmed) return;
  document.querySelector('.quick-prompts')?.remove();
  addMessage(trimmed, 'user');
  input.value = '';
  updateCounter();
  setTimeout(() => addMessage(getReply(trimmed), 'assistant'), 450);
}

function updateCounter() {
  characterCount.textContent = `${input.value.length} / 2000`;
  input.style.height = 'auto';
  input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
}

composer.addEventListener('submit', (event) => {
  event.preventDefault();
  submitMessage(input.value);
});

input.addEventListener('input', updateCounter);
input.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    composer.requestSubmit();
  }
});

document.querySelectorAll('.prompt-chip').forEach((button) => {
  button.addEventListener('click', () => submitMessage(button.textContent));
});