import { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, X, ArrowRight, UserCheck } from 'lucide-react';
import type { ClinicSettings, Language } from '../types.ts';
import { getTranslation } from '../i18n/translations.ts';

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  isError?: boolean;
}

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-[#0F1D2E]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

interface ChatbotWidgetProps {
  settings: ClinicSettings;
  lang: Language;
  onNavigate: (path: string) => void;
}

export function ChatbotWidget({ settings, lang, onNavigate }: ChatbotWidgetProps) {
  const [open, setOpen] = useState(false);
  const [chatLang, setChatLang] = useState<'ru' | 'ky'>(lang === 'ky' ? 'ky' : 'ru');
  const t = getTranslation(chatLang);

  const initialGreeting = (
    chatLang === 'ky' ? t.chatbot.greetingKy : t.chatbot.greeting
  ).replace('{clinic}', settings.clinic_name);

  const [messages, setMessages] = useState<ChatMessage[]>([{ role: 'model', text: initialGreeting }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [escalating, setEscalating] = useState(false);
  const [escName, setEscName] = useState('');
  const [escPhone, setEscPhone] = useState('');
  const [escNote, setEscNote] = useState('');
  const [escSent, setEscSent] = useState(false);
  const [escError, setEscError] = useState('');

  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const nextLang = lang === 'ky' ? 'ky' : 'ru';
    setChatLang(nextLang);
    const nextT = getTranslation(nextLang);
    const nextGreet = (nextLang === 'ky' ? nextT.chatbot.greetingKy : nextT.chatbot.greeting).replace(
      '{clinic}',
      settings.clinic_name
    );
    setMessages((prev) =>
      prev.length === 1 && prev[0].role === 'model' ? [{ role: 'model', text: nextGreet }] : prev
    );
  }, [lang, settings.clinic_name]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open, escalating]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const cleanHistory = messages.filter((m) => !m.isError).map(({ role, text }) => ({ role, text }));
    const nextMessages: ChatMessage[] = [...messages, { role: 'user', text: trimmed }];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          language: chatLang,
          history: cleanHistory,
        }),
      });
      let data: { reply?: string; error?: string } = {};
      try {
        data = (await res.json()) as { reply?: string; error?: string };
      } catch {
        data = {};
      }
      if (!res.ok || !data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'model',
            isError: true,
            text:
              data.error ||
              (chatLang === 'ky'
                ? 'Учурда жооп берүү мүмкүн болбой жатат. Администраторго кайрылсаңыз болот.'
                : 'Не удалось получить ответ прямо сейчас. Вы можете передать вопрос администратору.'),
          },
        ]);
      } else {
        setMessages((prev) => [...prev, { role: 'model', text: data.reply! }]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          isError: true,
          text:
            chatLang === 'ky'
              ? 'Байланыш үзүлдү. Кайра аракет кылыңыз же администраторго жазыңыз.'
              : 'Ошибка соединения. Попробуйте ещё раз или свяжитесь с администратором.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAction = (id: string, label: string) => {
    if (id === 'admin') {
      setEscalating(true);
      setEscSent(false);
      return;
    }
    if (id === 'book') {
      onNavigate('/booking');
      setOpen(false);
      return;
    }
    sendMessage(label);
  };

  const handleEscalateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEscError('');
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'chatbot',
          name: escName,
          phone: escPhone,
          message: escNote || messages[messages.length - 1]?.text || 'Запрос консультации',
          language: chatLang,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setEscError(data.error || 'Проверьте имя и телефон.');
        return;
      }
      setEscSent(true);
      setEscName('');
      setEscPhone('');
      setEscNote('');
      setMessages((prev) => [...prev, { role: 'model', text: t.chatbot.escalateSuccess }]);
    } catch {
      setEscError('Не удалось отправить заявку.');
    }
  };

  const switchChatLanguage = (next: 'ru' | 'ky') => {
    setChatLang(next);
    const nextT = getTranslation(next);
    const nextGreet = (next === 'ky' ? nextT.chatbot.greetingKy : nextT.chatbot.greeting).replace(
      '{clinic}',
      settings.clinic_name
    );
    if (messages.length === 1) {
      setMessages([{ role: 'model', text: nextGreet }]);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t.chatbot.title}
          className="flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#0F1D2E] text-white shadow-lg border border-[#B5945B]/40 hover:bg-[#1A2D44] transition-transform duration-150 hover:scale-[1.02] cursor-pointer"
        >
          <MessageSquare className="w-4 h-4 text-[#DFCEAE]" strokeWidth={1.75} />
          <span className="text-xs sm:text-sm font-medium whitespace-nowrap">
            {chatLang === 'ky' ? 'Онлайн-кеңешчи' : 'Онлайн-консультант'}
          </span>
        </button>
      ) : (
        <div className="w-[calc(100vw-2rem)] sm:w-[380px] h-[540px] max-h-[82vh] bg-white rounded-xl shadow-2xl border border-[#E5E0D5] flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-[#0F1D2E] text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
            <div>
              <div className="font-serif text-lg font-semibold leading-tight">{settings.clinic_name}</div>
              <div className="text-[11px] text-[#DFCEAE]">{t.chatbot.title}</div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex bg-white/10 rounded p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => switchChatLanguage('ru')}
                  className={`px-2 py-0.5 rounded cursor-pointer ${
                    chatLang === 'ru' ? 'bg-[#B5945B] text-[#0F1D2E] font-semibold' : 'text-white/80'
                  }`}
                >
                  RU
                </button>
                <button
                  type="button"
                  onClick={() => switchChatLanguage('ky')}
                  className={`px-2 py-0.5 rounded cursor-pointer ${
                    chatLang === 'ky' ? 'bg-[#B5945B] text-[#0F1D2E] font-semibold' : 'text-white/80'
                  }`}
                >
                  KY
                </button>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="p-1 text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Disclaimer */}
          <div className="px-4 py-2 bg-[#FAF9F6] border-b border-[#E5E0D5] text-[11px] text-[#6B7280]">
            {t.chatbot.disclaimer}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAF9F6]/50">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-[#0F1D2E] text-white'
                      : 'bg-white border border-[#E5E0D5] text-[#1F2937]'
                  }`}
                >
                  {msg.role === 'model' ? renderFormattedText(msg.text) : msg.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-[#E5E0D5] rounded-xl px-3.5 py-2 text-xs text-[#6B7280]">
                  {chatLang === 'ky' ? 'Жооп даярдалууда...' : 'Консультант печатает...'}
                </div>
              </div>
            )}

            {/* Quick buttons */}
            <div className="pt-2 flex flex-wrap gap-1.5">
              {t.chatbot.quickButtons.map((btn) => {
                const label = chatLang === 'ky' ? btn.labelKy : btn.labelRu;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => handleQuickAction(btn.id, label)}
                    className="text-xs px-2.5 py-1.5 rounded-md border border-[#E5E0D5] bg-white text-[#0F1D2E] hover:border-[#B5945B] hover:bg-[#FAF9F6] transition-colors cursor-pointer"
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Inline Escalation Form */}
            {escalating && (
              <form
                onSubmit={handleEscalateSubmit}
                className="mt-3 p-3.5 bg-white border border-[#B5945B]/50 rounded-xl space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#0F1D2E] flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-[#B5945B]" />
                    {t.chatbot.escalateTitle}
                  </span>
                  <button
                    type="button"
                    onClick={() => setEscalating(false)}
                    className="text-xs text-[#6B7280] hover:text-[#0F1D2E]"
                  >
                    ✕
                  </button>
                </div>
                {escSent ? (
                  <p className="text-xs text-emerald-700 font-medium">{t.chatbot.escalateSuccess}</p>
                ) : (
                  <>
                    <input
                      type="text"
                      required
                      value={escName}
                      onChange={(e) => setEscName(e.target.value)}
                      placeholder={t.formCommon.name}
                      className="w-full px-2.5 py-1.5 text-xs border border-[#E5E0D5] rounded bg-[#FAF9F6] focus:outline-none focus:border-[#B5945B]"
                    />
                    <input
                      type="tel"
                      required
                      value={escPhone}
                      onChange={(e) => setEscPhone(e.target.value)}
                      placeholder={t.formCommon.phone}
                      className="w-full px-2.5 py-1.5 text-xs border border-[#E5E0D5] rounded bg-[#FAF9F6] focus:outline-none focus:border-[#B5945B]"
                    />
                    <textarea
                      rows={2}
                      value={escNote}
                      onChange={(e) => setEscNote(e.target.value)}
                      placeholder={t.formCommon.message}
                      className="w-full px-2.5 py-1.5 text-xs border border-[#E5E0D5] rounded bg-[#FAF9F6] focus:outline-none focus:border-[#B5945B]"
                    />
                    {escError && <p className="text-[11px] text-red-600">{escError}</p>}
                    <button
                      type="submit"
                      className="w-full py-2 text-xs font-medium bg-[#0F1D2E] text-white rounded hover:bg-[#1A2D44] transition-colors cursor-pointer"
                    >
                      {t.chatbot.escalateSend}
                    </button>
                  </>
                )}
              </form>
            )}
            <div ref={endRef} />
          </div>

          {/* Direct Booking Strip */}
          <div className="px-3 py-1.5 bg-[#EFECE6]/70 border-t border-[#E5E0D5] flex items-center justify-between text-[11px]">
            <button
              type="button"
              onClick={() => {
                onNavigate('/booking');
                setOpen(false);
              }}
              className="inline-flex items-center gap-1 font-medium text-[#0F1D2E] hover:text-[#8F713D] cursor-pointer"
            >
              {chatLang === 'ky' ? 'Онлайн-календарга өтүү' : 'Открыть календарь записи'}
              <ArrowRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => setEscalating((prev) => !prev)}
              className="text-[#4B5563] hover:text-[#0F1D2E] underline cursor-pointer"
            >
              {chatLang === 'ky' ? 'Администратор' : 'Администратор'}
            </button>
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-3 bg-white border-t border-[#E5E0D5] flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.chatbot.placeholder}
              className="flex-1 px-3 py-2 text-sm border border-[#E5E0D5] rounded-md bg-[#FAF9F6] focus:outline-none focus:border-[#B5945B]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label={t.chatbot.send}
              className="p-2.5 rounded-md bg-[#0F1D2E] text-white hover:bg-[#1A2D44] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
