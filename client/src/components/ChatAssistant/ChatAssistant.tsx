import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCircle, X, Send, Mic, MicOff, Bot, User, AlertTriangle, Zap } from 'lucide-react';
import { sendChatMessage, buildChatContext } from '../../services/chatService';
import type { ChatContext } from '../../services/chatService';
import type { PatientVitals, TriageResult } from '../../types';
import './ChatAssistant.css';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  urgency?: 'low' | 'medium' | 'high' | 'critical';
}

interface QuickReply {
  label: string;
  message: string;
  icon: string;
}

const QUICK_REPLIES: QuickReply[] = [
  { label: 'What should I do?', message: 'What should I do based on my results?', icon: '🩺' },
  { label: 'Explain my result', message: 'Explain my triage results in detail', icon: '📊' },
  { label: 'Find hospital', message: 'How do I find a nearby hospital?', icon: '🏥' },
];

const FOLLOW_UP_TRIGGERS = [
  'how long', 'worse', 'getting better', 'breathless', 'dizzy', 'pain',
];

interface ChatAssistantProps {
  vitals: PatientVitals | null;
  triageResult: TriageResult | null;
  autoOpen?: boolean;
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function TypingIndicator() {
  return (
    <div className="typing-indicator">
      <span />
      <span />
      <span />
    </div>
  );
}

export default function ChatAssistant({ vitals, triageResult, autoOpen = false }: ChatAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [showQuickReplies, setShowQuickReplies] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  // Build context from parent state
  const context: ChatContext = buildChatContext(vitals, triageResult);

  // Auto-open on HIGH/CRITICAL
  useEffect(() => {
    if (autoOpen && !hasOpened && triageResult) {
      const level = triageResult.triage_level;
      if (level === 'HIGH' || level === 'CRITICAL') {
        const timer = setTimeout(() => {
          setIsOpen(true);
          setHasOpened(true);
        }, 1500);
        return () => clearTimeout(timer);
      }
    }
  }, [autoOpen, hasOpened, triageResult]);

  // Greeting message on first open
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      let greeting = '';
      const level = triageResult?.triage_level;

      if (level === 'CRITICAL') {
        greeting = `🚨 **Immediate Attention Required**\n\nYour risk score is **${triageResult?.risk_score}%** and your triage level is **CRITICAL**. Please seek emergency care immediately.\n\nI'm CareLens AI — I'm here to guide you right now. What would you like to know?`;
      } else if (level === 'HIGH') {
        greeting = `⚠️ **Your assessment shows HIGH risk** (${triageResult?.risk_score}%)\n\nBased on your vitals, you should seek medical attention soon. I'm CareLens AI and I can help you understand your results and guide your next steps.\n\nWhat would you like to know?`;
      } else if (vitals) {
        greeting = `👋 Hello! I'm **CareLens AI**, your personal health guidance assistant.\n\nI can see your vitals have been assessed. Your current risk level is **${level || 'pending'}**. How can I help you today?`;
      } else {
        greeting = `👋 Hello! I'm **CareLens AI**, your personal health guidance assistant.\n\nI can help you:\n• Understand your triage results\n• Guide you on next steps\n• Answer health-related questions\n\nI work best after you complete a triage assessment. How can I help you?`;
      }

      const greetMsg: Message = {
        id: generateId(),
        role: 'assistant',
        content: greeting,
        timestamp: new Date(),
        urgency: level?.toLowerCase() as Message['urgency'],
      };
      setMessages([greetMsg]);
    }
  }, [isOpen, messages.length, triageResult, vitals]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 300);
    }
  }, [isOpen]);

  const handleSend = useCallback(async (text?: string) => {
    const messageText = (text || inputValue).trim();
    if (!messageText || isLoading) return;

    setInputValue('');
    setShowQuickReplies(false);

    const userMsg: Message = {
      id: generateId(),
      role: 'user',
      content: messageText,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const response = await sendChatMessage(messageText, context);
      const assistantMsg: Message = {
        id: generateId(),
        role: 'assistant',
        content: response.reply,
        timestamp: new Date(response.timestamp),
        urgency: response.urgency,
      };
      setMessages(prev => [...prev, assistantMsg]);

      // Show quick replies again if message was a follow-up trigger
      const lc = messageText.toLowerCase();
      const isFollowUp = FOLLOW_UP_TRIGGERS.some(t => lc.includes(t));
      if (!isFollowUp) setShowQuickReplies(true);
    } catch {
      const errorMsg: Message = {
        id: generateId(),
        role: 'assistant',
        content: `I'm having trouble connecting right now. If you're experiencing a medical emergency, please **call 911 immediately**.\n\n*This is not a medical diagnosis. Please consult a healthcare professional.*`,
        timestamp: new Date(),
        urgency: 'low',
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  }, [inputValue, isLoading, context]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleVoiceInput = useCallback(() => {
    const SpeechRecognitionAPI =
      (window as unknown as { SpeechRecognition?: typeof SpeechRecognition; webkitSpeechRecognition?: typeof SpeechRecognition }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: typeof SpeechRecognition }).webkitSpeechRecognition;

    if (!SpeechRecognitionAPI) return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognitionAPI();
    recognitionRef.current = recognition;
    recognition.lang = 'en-US';
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInputValue(transcript);
      setIsListening(false);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognition.start();
    setIsListening(true);
  }, [isListening]);

  const urgencyColor = (urgency?: string) => {
    switch (urgency) {
      case 'critical': return 'var(--color-danger-500)';
      case 'high': return '#f97316';
      case 'medium': return 'var(--color-warning-500)';
      default: return 'var(--color-primary-500)';
    }
  };

  const renderMessageContent = (content: string) => {
    // Convert markdown-like formatting
    return content
      .split('\n')
      .map((line, i) => {
        const boldLine = line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
        const italicLine = boldLine.replace(/\*(.+?)\*/g, '<em>$1</em>');
        if (line.startsWith('• ') || line.startsWith('- ')) {
          return <li key={i} dangerouslySetInnerHTML={{ __html: italicLine.slice(2) }} />;
        }
        if (/^\d+\.\s/.test(line)) {
          return <li key={i} dangerouslySetInnerHTML={{ __html: italicLine.replace(/^\d+\.\s/, '') }} />;
        }
        if (line.trim() === '') return <br key={i} />;
        return <p key={i} dangerouslySetInnerHTML={{ __html: italicLine }} />;
      });
  };

  const hasSpeechAPI = !!(
    (window as unknown as Record<string, unknown>).SpeechRecognition ||
    (window as unknown as Record<string, unknown>).webkitSpeechRecognition
  );

  const triggerLevel = triageResult?.triage_level;
  const buttonPulse = triggerLevel === 'CRITICAL' || triggerLevel === 'HIGH';

  return (
    <>
      {/* Floating Chat Button */}
      <div className="chat-fab-wrapper">
        <AnimatePresence>
          {!isOpen && buttonPulse && (
            <motion.div
              className="chat-fab-ring"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: [1, 1.4, 1.4], opacity: [0.6, 0, 0] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeOut' }}
            />
          )}
        </AnimatePresence>

        <motion.button
          id="chat-fab-btn"
          className={`chat-fab ${buttonPulse ? 'chat-fab--urgent' : ''}`}
          onClick={() => setIsOpen(prev => !prev)}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          aria-label={isOpen ? 'Close chat' : 'Open CareLens AI Assistant'}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.5 }}
        >
          <AnimatePresence mode="wait">
            {isOpen ? (
              <motion.span key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}>
                <X size={24} />
              </motion.span>
            ) : (
              <motion.span key="open" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.2 }}>
                <MessageCircle size={24} />
              </motion.span>
            )}
          </AnimatePresence>
          {!isOpen && messages.length > 0 && (
            <span className="chat-fab-badge">{messages.filter(m => m.role === 'assistant').length}</span>
          )}
        </motion.button>
      </div>

      {/* Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="chat-panel"
            className="chat-panel glass-card"
            initial={{ opacity: 0, scale: 0.88, y: 40, transformOrigin: 'bottom right' }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.88, y: 40 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
          >
            {/* Header */}
            <div className="chat-header">
              <div className="chat-header-left">
                <div className="chat-avatar">
                  <Bot size={18} />
                  <span className="chat-status-dot" />
                </div>
                <div>
                  <h3 className="chat-title">CareLens AI</h3>
                  <p className="chat-subtitle">Health Guidance Assistant</p>
                </div>
              </div>
              <div className="chat-header-right">
                {triageResult && (
                  <span
                    className="chat-level-badge"
                    style={{ borderColor: urgencyColor(triageResult.triage_level.toLowerCase()) }}
                  >
                    <Zap size={10} />
                    {triageResult.triage_level}
                  </span>
                )}
                <button className="chat-close-btn" onClick={() => setIsOpen(false)} aria-label="Close">
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Disclaimer banner */}
            <div className="chat-disclaimer">
              <AlertTriangle size={12} />
              <span>AI guidance only — not a medical diagnosis</span>
            </div>

            {/* Messages */}
            <div className="chat-messages" id="chat-messages-container">
              <AnimatePresence initial={false}>
                {messages.map(msg => (
                  <motion.div
                    key={msg.id}
                    className={`chat-message chat-message--${msg.role}`}
                    initial={{ opacity: 0, y: 12, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                  >
                    {msg.role === 'assistant' && (
                      <div className="chat-message-avatar">
                        <Bot size={14} />
                      </div>
                    )}
                    <div className="chat-bubble-wrap">
                      <div
                        className="chat-bubble"
                        style={
                          msg.role === 'assistant' && msg.urgency && msg.urgency !== 'low'
                            ? { borderLeft: `3px solid ${urgencyColor(msg.urgency)}` }
                            : {}
                        }
                      >
                        <div className="chat-bubble-content">
                          {renderMessageContent(msg.content)}
                        </div>
                      </div>
                      <span className="chat-timestamp">{formatTime(msg.timestamp)}</span>
                    </div>
                    {msg.role === 'user' && (
                      <div className="chat-message-avatar chat-message-avatar--user">
                        <User size={14} />
                      </div>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>

              {/* Typing Indicator */}
              <AnimatePresence>
                {isLoading && (
                  <motion.div
                    className="chat-message chat-message--assistant"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                  >
                    <div className="chat-message-avatar"><Bot size={14} /></div>
                    <div className="chat-bubble-wrap">
                      <div className="chat-bubble">
                        <TypingIndicator />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div ref={messagesEndRef} />
            </div>

            {/* Quick Replies */}
            <AnimatePresence>
              {showQuickReplies && !isLoading && (
                <motion.div
                  className="chat-quick-replies"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {QUICK_REPLIES.map(qr => (
                    <button
                      key={qr.label}
                      className="chat-quick-reply-btn"
                      onClick={() => handleSend(qr.message)}
                      id={`quick-reply-${qr.label.replace(/\s+/g, '-').toLowerCase()}`}
                    >
                      <span>{qr.icon}</span>
                      {qr.label}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Input Area */}
            <div className="chat-input-area">
              <div className="chat-input-row">
                {hasSpeechAPI && (
                  <button
                    id="chat-voice-btn"
                    className={`chat-voice-btn ${isListening ? 'chat-voice-btn--active' : ''}`}
                    onClick={handleVoiceInput}
                    aria-label={isListening ? 'Stop recording' : 'Start voice input'}
                    title={isListening ? 'Stop recording' : 'Voice input'}
                  >
                    {isListening ? <MicOff size={18} /> : <Mic size={18} />}
                  </button>
                )}
                <input
                  ref={inputRef}
                  id="chat-input"
                  className="chat-input"
                  type="text"
                  placeholder="Ask about your health results…"
                  value={inputValue}
                  onChange={e => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={isLoading}
                  maxLength={500}
                  autoComplete="off"
                />
                <motion.button
                  id="chat-send-btn"
                  className="chat-send-btn"
                  onClick={() => handleSend()}
                  disabled={!inputValue.trim() || isLoading}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  aria-label="Send message"
                >
                  <Send size={18} />
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
