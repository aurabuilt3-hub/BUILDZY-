import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MessageCircle,
  X,
  Send,
  Sparkles,
  Bot,
  AlertTriangle,
  RotateCcw,
  ArrowRight,
  Cpu,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  aiEstimationService,
  type ChatHistoryTurn,
  type ChatProjectContext,
} from '../../lib/pricing/aiEstimationService';

interface ChatMessageUI {
  id: string;
  role: 'user' | 'model';
  text: string;
  isAiGenerated?: boolean;
  provider?: string;
  fallbackReason?: string;
  suggestedActions?: { label: string; route: string }[];
  error?: string;
}

const SESSION_CHAT_KEY = 'buildzy_ai_chat_history_v1';

const WELCOME_MESSAGE: ChatMessageUI = {
  id: 'welcome-msg',
  role: 'model',
  text: 'Namaste! I am the Buildzy AI Project Assistant. Ask me about Indian home construction budgets in ₹, Visakhapatnam/city pricing, Basic vs Standard vs Premium/Pro specs, cement & Fe-550D steel quantities, or project timelines.',
  isAiGenerated: false,
  provider: 'system_greeting',
  suggestedActions: [
    { label: 'Plan Project', route: '/plan-project' },
    { label: 'Compare Tiers', route: '/compare' },
  ],
};

export const BuildzyChatbot: React.FC = () => {
  const { draftPlan } = useApp();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [backendStatus, setBackendStatus] = useState<{ hasApiKey: boolean; checked: boolean }>({
    hasApiKey: false,
    checked: false,
  });

  const [messages, setMessages] = useState<ChatMessageUI[]>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_CHAT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage failures
    }
    return [WELCOME_MESSAGE];
  });

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const msgCounterRef = useRef<number>(1);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_CHAT_KEY, JSON.stringify(messages.slice(-20)));
    } catch {
      // Ignore storage errors
    }
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  // Check real backend AI health when chatbot opens
  useEffect(() => {
    if (!isOpen || backendStatus.checked) return;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.ai) {
          setBackendStatus({ hasApiKey: Boolean(data.ai.hasApiKey), checked: true });
        } else {
          setBackendStatus({ hasApiKey: false, checked: true });
        }
      })
      .catch(() => {
        setBackendStatus({ hasApiKey: false, checked: true });
      });
  }, [isOpen, backendStatus.checked]);

  const buildProjectContext = (): ChatProjectContext | undefined => {
    if (!draftPlan) return undefined;
    return {
      title: draftPlan.title,
      category: draftPlan.category,
      cityName: draftPlan.cityName || draftPlan.cityId,
      locality: draftPlan.locality,
      builtUpAreaSqFt: draftPlan.builtUpArea,
      floorConfigLabel: draftPlan.floorConfigLabel,
      floorCount: draftPlan.floorCount,
      tier: draftPlan.tier,
      estimatedBudgetINR: draftPlan.estimatedBudget,
      estimatedDurationDays: draftPlan.estimatedDurationDays,
    };
  };

  const sendMessage = async (textOverride?: string) => {
    const cleanText = (textOverride ?? inputText).trim();
    if (!cleanText || isLoading) {
      if (!cleanText) setErrorBanner('Please type a question before sending.');
      return;
    }

    setErrorBanner(null);
    msgCounterRef.current += 1;
    const userMsg: ChatMessageUI = {
      id: `u-${msgCounterRef.current}`,
      role: 'user',
      text: cleanText,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!textOverride) setInputText('');
    setIsLoading(true);

    // Exclude initial welcome greeting from history passed to backend
    const apiHistory: ChatHistoryTurn[] = nextMessages
      .filter((m) => m.id !== 'welcome-msg')
      .slice(0, -1)
      .map((m) => ({ role: m.role, text: m.text }));

    try {
      const result = await aiEstimationService.chatWithAssistantAsync(
        cleanText,
        apiHistory,
        buildProjectContext()
      );

      setBackendStatus({ hasApiKey: result.hasApiKey, checked: true });

      if (result.error) {
        setErrorBanner(result.error);
      }

      msgCounterRef.current += 1;
      const botMsg: ChatMessageUI = {
        id: `m-${msgCounterRef.current}`,
        role: 'model',
        text: result.reply,
        isAiGenerated: result.isAiGenerated,
        provider: result.provider,
        fallbackReason: result.fallbackReason,
        suggestedActions: result.suggestedActions,
        error: result.error,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      setErrorBanner(err?.message || 'Failed to send message.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetChat = () => {
    setMessages([WELCOME_MESSAGE]);
    setErrorBanner(null);
    try {
      sessionStorage.removeItem(SESSION_CHAT_KEY);
    } catch {
      // Ignore
    }
  };

  return (
    <>
      {/* Floating Chatbot Launcher Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Buildzy AI Assistant"
          className="fixed bottom-5 right-5 z-40 bg-brand-600 hover:bg-brand-700 text-white px-4 py-3.5 rounded-2xl shadow-soft-xl border border-brand-400/40 flex items-center gap-2.5 transition-all hover:scale-105 group"
        >
          <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center">
            <MessageCircle className="w-4 h-4 text-white" />
          </div>
          <div className="text-left hidden sm:block">
            <span className="text-xs font-extrabold block leading-tight">Buildzy AI Assistant</span>
            <span className="text-[10px] text-brand-100 block leading-tight">Ask budgets, specs &amp; Vizag rates</span>
          </div>
        </button>
      )}

      {/* Chatbot Window (Responsive Mobile Bottom Sheet + Desktop Corner Drawer) */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Buildzy AI Assistant Chat"
          className="fixed bottom-0 right-0 sm:bottom-5 sm:right-5 z-50 w-full sm:w-[410px] h-[85vh] sm:h-[600px] bg-white sm:rounded-3xl rounded-t-3xl border border-[#E3EAF4] shadow-2xl flex flex-col overflow-hidden animate-fade-in"
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-navy-900 to-brand-900 text-white p-4 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-brand-500/30 border border-brand-300/40 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5 text-brand-200" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold truncate">Buildzy AI Assistant</h3>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-300">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      backendStatus.hasApiKey ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                  <span className="truncate">
                    {!backendStatus.checked
                      ? 'Checking backend...'
                      : backendStatus.hasApiKey
                      ? 'Gemini AI Connected'
                      : 'Offline Domain Mode (No GEMINI_API_KEY)'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleResetChat}
                title="Clear conversation"
                aria-label="Clear conversation"
                className="p-2 rounded-xl hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close chat"
                aria-label="Close chat"
                className="p-2 rounded-xl hover:bg-white/10 text-slate-300 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Active Context Pill */}
          {draftPlan && (
            <div className="px-4 py-2 bg-[#F5F9FF] border-b border-[#E3EAF4] flex items-center justify-between text-[11px] text-slate-600 shrink-0">
              <span className="truncate">
                <strong className="text-navy-900">Context:</strong> {draftPlan.category || 'Project'} &bull;{' '}
                {draftPlan.builtUpArea.toLocaleString('en-IN')} sq.ft &bull; {draftPlan.cityName || draftPlan.location}
              </span>
            </div>
          )}

          {/* Messages Scroll Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F9FBFE]">
            {messages.map((m) => (
              <div key={m.id} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[88%] rounded-2xl p-3 text-xs leading-relaxed whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-brand-500 text-white rounded-br-none shadow-xs'
                      : 'bg-white text-navy-900 border border-[#E3EAF4] rounded-bl-none shadow-2xs'
                  }`}
                >
                  {m.text}

                  {m.role === 'model' && m.id !== 'welcome-msg' && (
                    <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                      <span className="flex items-center gap-1">
                        {m.isAiGenerated ? (
                          <>
                            <Sparkles className="w-3 h-3 text-emerald-600" />
                            <span className="text-emerald-700 font-semibold">Gemini Live</span>
                          </>
                        ) : (
                          <span>
                            Deterministic Fallback (
                            {m.fallbackReason === 'missing_api_key'
                              ? 'API key not set'
                              : m.fallbackReason || 'offline'}
                            )
                          </span>
                        )}
                      </span>
                    </div>
                  )}

                  {m.suggestedActions && m.suggestedActions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.suggestedActions.map((act) => (
                        <button
                          key={act.route}
                          type="button"
                          onClick={() => {
                            setIsOpen(false);
                            navigate(act.route);
                          }}
                          className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 hover:bg-brand-100 border border-brand-200 flex items-center gap-1"
                        >
                          <span>{act.label}</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex items-start">
                <div className="bg-white border border-[#E3EAF4] rounded-2xl rounded-bl-none px-3.5 py-2.5 text-xs text-slate-500 flex items-center gap-2">
                  <Cpu className="w-3.5 h-3.5 text-brand-500 animate-spin" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Starter Chips */}
          {messages.length <= 2 && (
            <div className="px-3 py-2 bg-white border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto shrink-0">
              {[
                'Cost for 3,000 sq ft G+2 in Visakhapatnam?',
                'Compare Basic vs Standard vs Premium',
                'How much cement & steel per sq ft?',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="text-[11px] font-semibold whitespace-nowrap px-2.5 py-1 rounded-full bg-[#F5F9FF] hover:bg-brand-50 text-brand-700 border border-brand-200 transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {/* Error Banner */}
          {errorBanner && (
            <div className="px-3 py-1.5 bg-amber-50 border-t border-amber-200 text-[11px] text-amber-800 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1.5 truncate">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="truncate">{errorBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorBanner(null)}
                className="font-bold text-amber-900 shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Message Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 bg-white border-t border-[#E3EAF4] flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask about costs in ₹, materials, Vizag..."
              className="flex-1 bg-[#F8FBFF] border border-[#E3EAF4] rounded-xl px-3.5 py-2.5 text-xs text-navy-900 focus:outline-none focus:border-brand-500"
            />
            <button
              type="submit"
              disabled={isLoading || !inputText.trim()}
              aria-label="Send message"
              className="bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white p-2.5 rounded-xl shadow-xs transition-colors flex items-center justify-center shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
