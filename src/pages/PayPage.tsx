import { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard } from 'lucide-react';
import type { Language } from '../types.ts';
import { formatKgs } from '../utils/locale.ts';

interface PayPageProps {
  lang: Language;
  bookingCode?: string;
  sessionId?: string;
  canceled?: boolean;
}

const TEXT = {
  ru: {
    title: 'Предоплата за приём',
    note: 'Тестовый режим: настоящие деньги не списываются. Не вводите данные своей карты, используйте тестовую 4242 4242 4242 4242, любую будущую дату и любой CVC.',
    pay: 'Оплатить через Stripe (тест)',
    booking: 'Код записи',
    paid: 'Тестовая оплата прошла успешно',
    unpaid: 'Оплата не завершена',
    canceled: 'Оплата отменена. Можно попробовать ещё раз.',
    checking: 'Проверяем платёж…',
    off: 'Тестовая оплата пока не настроена.',
    fail: 'Ошибка сети. Попробуйте ещё раз.',
  },
  ky: {
    title: 'Кабыл алуу үчүн алдын ала төлөм',
    note: 'Сыноо режими: чыныгы акча алынбайт. Өз картаңыздын маалыматын киргизбеңиз, сыноо картасын колдонуңуз: 4242 4242 4242 4242, келечектеги каалаган дата жана каалаган CVC.',
    pay: 'Stripe аркылуу төлөө (сыноо)',
    booking: 'Жазылуу коду',
    paid: 'Сыноо төлөмү ийгиликтүү өттү',
    unpaid: 'Төлөм аяктаган жок',
    canceled: 'Төлөм жокко чыгарылды. Кайра аракет кылсаңыз болот.',
    checking: 'Төлөм текшерилүүдө…',
    off: 'Сыноо төлөмү азырынча жөндөлгөн эмес.',
    fail: 'Тармак катасы. Кайра аракет кылыңыз.',
  },
  en: {
    title: 'Appointment deposit',
    note: 'Test mode: no real money is charged. Do not enter your own card; use the test card 4242 4242 4242 4242, any future date and any CVC.',
    pay: 'Pay with Stripe (test)',
    booking: 'Booking code',
    paid: 'Test payment succeeded',
    unpaid: 'Payment was not completed',
    canceled: 'Payment canceled. You can try again.',
    checking: 'Checking the payment…',
    off: 'Test payments are not configured yet.',
    fail: 'Network error. Please try again.',
  },
};

export function PayPage({ lang, bookingCode, sessionId, canceled }: PayPageProps) {
  const t = TEXT[lang];
  const [config, setConfig] = useState<{ enabled: boolean; amountKgs: number } | null>(null);
  const [result, setResult] = useState<{ paid: boolean; amountKgs: number; bookingCode: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const url = sessionId
      ? `/api/payments/status?session_id=${encodeURIComponent(sessionId)}`
      : '/api/payments/config';
    fetch(url)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) setError(data.error || t.fail);
        else if (sessionId) setResult(data);
        else setConfig(data);
      })
      .catch(() => setError(t.fail));
  }, [sessionId, t.fail]);

  const startPayment = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingCode }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (res.ok && data.url) {
        window.location.assign(data.url);
        return;
      }
      setError(data.error || t.fail);
    } catch {
      setError(t.fail);
    }
    setBusy(false);
  };

  return (
    <div className="py-16 lg:py-24 bg-[#FAF9F6]">
      <div className="max-w-xl mx-auto px-4">
        <div className="rounded-xl border border-[#B5945B]/60 bg-white p-8 sm:p-10 space-y-6">
          <h1 className="font-serif text-3xl text-[#0F1D2E]">{t.title}</h1>

          {sessionId ? (
            result ? (
              <div className="space-y-3">
                <p className="flex items-center gap-3 text-lg text-[#0F1D2E]">
                  {result.paid && <CheckCircle2 className="w-7 h-7 text-[#8F713D] shrink-0" />}
                  {result.paid ? t.paid : t.unpaid}
                </p>
                <p className="text-sm text-[#4B5563] tabular-nums">
                  {formatKgs(result.amountKgs)} KGS
                  {result.bookingCode && ` · ${t.booking}: ${result.bookingCode}`}
                </p>
              </div>
            ) : (
              !error && <p className="text-sm text-[#4B5563]">{t.checking}</p>
            )
          ) : (
            <>
              <p className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900">{t.note}</p>
              {canceled && <p className="text-sm text-[#4B5563]">{t.canceled}</p>}
              {bookingCode && (
                <p className="text-sm text-[#4B5563]">
                  {t.booking}: <span className="font-semibold text-[#0F1D2E]">{bookingCode}</span>
                </p>
              )}
              {config && (
                <p className="font-serif text-4xl text-[#0F1D2E] tabular-nums">{formatKgs(config.amountKgs)} KGS</p>
              )}
              {config && !config.enabled && <p className="text-sm text-red-600">{t.off}</p>}
              <button
                type="button"
                onClick={startPayment}
                disabled={busy || !config?.enabled}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-[#0F1D2E] text-white text-sm font-medium hover:bg-[#1A2D44] disabled:opacity-50 cursor-pointer"
              >
                <CreditCard className="w-4 h-4 text-[#DFCEAE]" />
                {t.pay}
              </button>
            </>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>
      </div>
    </div>
  );
}
