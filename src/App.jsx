import { useEffect, useRef, useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import systemInstruction from '../system_instruction.md?raw';

const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
const gemini = apiKey ? new GoogleGenAI({ apiKey }) : null;
const model = 'gemini-3.8-flash';

const promptOptions = [
  'How can I reduce network issues?',
  'Help me understand my data plan bill',
  'My mobile data is not working',
];

function App() {
  const [messages, setMessages] = useState([
    {
      type: 'assistant',
      text: 'Hello! I can help with your mobile plan, billing, device connectivity, or network. What’s going on?',
    },
  ]);
  const [input, setInput] = useState('');
  const [interactionId, setInteractionId] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const conversationRef = useRef(null);

  useEffect(() => {
    conversationRef.current?.scrollTo({
      top: conversationRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages]);

  async function submitMessage(text) {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;

    setMessages((current) => [...current, { type: 'user', text: trimmed }]);
    setInput('');
    setError('');
    setIsSending(true);

    try {
      if (!gemini) {
        throw new Error(
          'Gemini is not configured. Set GEMINI_API_KEY in .env or VITE_GEMINI_API_KEY in deployment settings.',
        );
      }

      const interaction = await gemini.interactions.create({
        model,
        input: trimmed,
        system_instruction: systemInstruction,
        previous_interaction_id: interactionId || undefined,
      });

      setInteractionId(interaction.id);
      setMessages((current) => [
        ...current,
        { type: 'assistant', text: interaction.output_text || 'I could not generate a response.' },
      ]);
    } catch (requestError) {
      setError(requestError.message || 'Could not reach Gemini.');
    } finally {
      setIsSending(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    submitMessage(input);
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      submitMessage(input);
    }
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">R</span>
          <div>
            <strong>Relay</strong>
            <span>Customer support</span>
          </div>
        </div>

        <div className="sidebar-copy">
          <span className="eyebrow">AI assistant</span>
          <h1>Help that keeps people connected.</h1>
          <p>Ask about plans, billing, devices, or network issues and get a clear next step.</p>
        </div>

        <div className="support-note">
          <span className="status-dot" aria-hidden="true"></span>
          <div>
            <strong>Support online</strong>
            <span>Replies are generated instantly</span>
          </div>
        </div>
      </aside>

      <section className="chat-panel" aria-label="Customer support chat">
        <header className="chat-header">
          <div>
            <span className="eyebrow">Telecom support</span>
            <h2>How can we help?</h2>
          </div>
          <div className="assistant-badge">
            <span className="status-dot" aria-hidden="true"></span> AI assistant
          </div>
        </header>

        <div className="conversation" ref={conversationRef} aria-live="polite">
          {messages.map((message, index) =>
            message.type === 'user' ? (
              <div className="message user-message" key={index}>
                <div className="message-content">
                  <span className="message-label">You</span>
                  <p>{message.text}</p>
                </div>
              </div>
            ) : (
              <div className="message assistant-message" key={index}>
                <div className="avatar" aria-hidden="true">R</div>
                <div className="message-content">
                  <span className="message-label">Relay assistant</span>
                  <p>{message.text}</p>
                  <time>Just now</time>
                </div>
              </div>
            ),
          )}

          {messages.length === 1 && (
            <div className="quick-prompts" aria-label="Suggested questions">
              {promptOptions.map((prompt) => (
                <button
                  type="button"
                  className="prompt-chip"
                  key={prompt}
                  onClick={() => submitMessage(prompt)}
                  disabled={isSending}
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}
          {isSending && <p className="typing" role="status">Relay is replying...</p>}
          {error && <p className="typing" role="alert">{error}</p>}
        </div>

        <form className="composer" onSubmit={handleSubmit}>
          <label className="sr-only" htmlFor="message-input">Your message</label>
          <textarea
            id="message-input"
            rows="1"
            maxLength="2000"
            placeholder="Describe your issue..."
            value={input}
            disabled={isSending}
            onChange={(event) => {
              setInput(event.target.value);
              event.target.style.height = 'auto';
              event.target.style.height = `${Math.min(event.target.scrollHeight, 120)}px`;
            }}
            onKeyDown={handleKeyDown}
            required
          />
          <div className="composer-footer">
            <span>{input.length} / 2000</span>
            <button className="send-button" type="submit" aria-label="Send message" disabled={isSending}>
              <span>{isSending ? 'Sending' : 'Send'}</span>
              <span aria-hidden="true">&#8594;</span>
            </button>
          </div>
        </form>
        <p className="privacy-note">Never share passwords, payment card numbers, or one-time codes.</p>
      </section>
    </main>
  );
}

export default App;
