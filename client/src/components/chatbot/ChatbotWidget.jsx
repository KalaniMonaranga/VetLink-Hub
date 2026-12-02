import { useEffect, useRef, useState } from 'react';
import { PawPrint, Send, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { chatbotService } from '../../services/chatbotService';
import { normalizeApiError } from '../../services/apiError';

const WELCOME_MESSAGE = {
  role: 'assistant',
  content:
    "Hi, I'm MyPetBot! Ask me anything about how VetLink-Hub works — booking appointments, nearby clinics, emergency triage, verifications, and more.",
};

export function ChatbotWidget() {
  const { isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState(null);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  if (!isAuthenticated) {
    return null;
  }

  const handleSend = async (event) => {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || isSending) return;

    const nextMessages = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextMessages);
    setDraft('');
    setIsSending(true);
    setError(null);

    try {
      const history = nextMessages
        .filter((m) => m !== WELCOME_MESSAGE)
        .map((m) => ({ role: m.role, content: m.content }));
      const reply = await chatbotService.sendMessage(trimmed, history);
      setMessages((current) => [...current, { role: 'assistant', content: reply }]);
    } catch (err) {
      const normalized = normalizeApiError(err);
      setError(normalized.message || 'MyPetBot is unavailable right now.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="chatbot-widget">
      {isOpen && (
        <div className="chatbot-widget__panel" role="dialog" aria-label="MyPetBot assistant">
          <div className="chatbot-widget__header">
            <div className="chatbot-widget__header-title">
              <PawPrint aria-hidden="true" size={18} />
              <span>MyPetBot</span>
            </div>
            <button
              type="button"
              className="chatbot-widget__close"
              onClick={() => setIsOpen(false)}
              aria-label="Close MyPetBot"
            >
              <X aria-hidden="true" size={18} />
            </button>
          </div>

          <div className="chatbot-widget__messages" ref={scrollRef}>
            {messages.map((msg, index) => (
              <div
                key={index}
                className={`chatbot-widget__bubble chatbot-widget__bubble--${msg.role}`}
              >
                {msg.content}
              </div>
            ))}
            {isSending && (
              <div className="chatbot-widget__bubble chatbot-widget__bubble--assistant chatbot-widget__bubble--typing">
                MyPetBot is typing...
              </div>
            )}
            {error && <p className="chatbot-widget__error">{error}</p>}
          </div>

          <form className="chatbot-widget__input-row" onSubmit={handleSend}>
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ask MyPetBot a question..."
              disabled={isSending}
              aria-label="Message to MyPetBot"
            />
            <button type="submit" disabled={isSending || !draft.trim()} aria-label="Send message">
              <Send aria-hidden="true" size={18} />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        className="chatbot-widget__toggle"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={isOpen ? 'Close MyPetBot' : 'Open MyPetBot'}
      >
        {isOpen ? <X aria-hidden="true" size={26} /> : <PawPrint aria-hidden="true" size={26} />}
      </button>
    </div>
  );
}
