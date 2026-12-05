import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import type { Language } from '../types.ts';
import { getTranslation } from '../i18n/translations.ts';

interface CallbackFormProps {
  lang: Language;
  source?: 'contact' | 'callback';
}

export function CallbackForm({ lang, source = 'callback' }: CallbackFormProps) {
  const t = getTranslation(lang);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSending(true);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source, name, phone, message, language: lang }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(data.error || 'Проверьте введённые данные.');
      } else {
        setSent(true);
        setName('');
        setPhone('');
        setMessage('');
      }
    } catch {
      setError('Не удалось отправить заявку. Попробуйте ещё раз.');
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="p-6 rounded-xl border border-[#B5945B]/50 bg-[#FAF9F6] flex items-start gap-3">
        <CheckCircle2 className="w-5 h-5 text-[#8F713D] shrink-0 mt-0.5" />
        <div className="space-y-2">
          <p className="text-sm font-medium text-[#0F1D2E]">{t.formCommon.sent}</p>
          <button
            type="button"
            onClick={() => setSent(false)}
            className="text-xs text-[#8F713D] underline underline-offset-4 cursor-pointer"
          >
            {lang === 'ky' ? 'Дагы жазуу' : lang === 'en' ? 'Send another message' : 'Отправить ещё одно обращение'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t.formCommon.name}
          className="w-full px-4 py-3 text-sm bg-[#FAF9F6] border border-[#E5E0D5] rounded-lg text-[#0F1D2E] placeholder:text-[#9CA3AF] focus:outline-none focus:bg-white focus:border-[#B5945B] transition-colors"
        />
        <input
          type="tel"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder={t.formCommon.phone}
          className="w-full px-4 py-3 text-sm bg-[#FAF9F6] border border-[#E5E0D5] rounded-lg text-[#0F1D2E] placeholder:text-[#9CA3AF] focus:outline-none focus:bg-white focus:border-[#B5945B] transition-colors"
        />
      </div>
      <textarea
        rows={3}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder={t.formCommon.message}
        className="w-full px-4 py-3 text-sm bg-[#FAF9F6] border border-[#E5E0D5] rounded-lg text-[#0F1D2E] placeholder:text-[#9CA3AF] focus:outline-none focus:bg-white focus:border-[#B5945B] transition-colors"
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={sending}
        className="px-7 py-3.5 rounded-md bg-[#0F1D2E] text-white text-sm font-medium hover:bg-[#192D46] shadow-[0_4px_14px_rgba(15,29,46,0.16)] transition-all disabled:opacity-50 cursor-pointer"
      >
        {sending ? '...' : t.formCommon.send}
      </button>
    </form>
  );
}
