import type { Express, Request, Response } from 'express';

// Test payments only: live keys are rejected so this demo can never charge real money.
const STRIPE_API = 'https://api.stripe.com/v1/checkout/sessions';
const DEPOSIT_KGS = 1000;

function getTestKey(): string | null {
  const key = (process.env.STRIPE_SECRET_KEY || '').trim();
  return /^(sk|rk)_test_/.test(key) ? key : null;
}

function getBaseUrl(req: Request): string {
  const configured = (process.env.APP_URL || '').trim().replace(/\/$/, '');
  if (/^https?:\/\//.test(configured)) return configured;
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol).split(',')[0];
  return `${proto}://${req.get('host')}`;
}

async function callStripe(key: string, url: string, body?: URLSearchParams) {
  const response = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${key}` },
    body,
    signal: AbortSignal.timeout(15000),
  });
  const data = (await response.json()) as {
    url?: string;
    payment_status?: string;
    amount_total?: number;
    metadata?: { booking_code?: string };
    error?: { message?: string };
  };
  if (!response.ok) throw new Error(data.error?.message || `Stripe error ${response.status}`);
  return data;
}

export function registerPaymentRoutes(app: Express) {
  app.get('/api/payments/config', (_req: Request, res: Response) => {
    res.json({ enabled: Boolean(getTestKey()), amountKgs: DEPOSIT_KGS });
  });

  app.post('/api/payments/checkout', async (req: Request, res: Response) => {
    const key = getTestKey();
    if (!key) {
      res.status(503).json({ error: 'Тестовая оплата не настроена: нужен ключ STRIPE_SECRET_KEY (sk_test_...).' });
      return;
    }
    const bookingCode = String(req.body?.bookingCode || '').replace(/[^\w-]/g, '').slice(0, 40);
    const base = getBaseUrl(req);
    const params = new URLSearchParams({
      mode: 'payment',
      'line_items[0][quantity]': '1',
      'line_items[0][price_data][currency]': 'kgs',
      'line_items[0][price_data][unit_amount]': String(DEPOSIT_KGS * 100),
      'line_items[0][price_data][product_data][name]': 'AURA DENTAL: предоплата за приём (тест)',
      'metadata[booking_code]': bookingCode,
      success_url: `${base}/pay?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/pay?canceled=1${bookingCode ? `&booking=${bookingCode}` : ''}`,
    });
    try {
      const session = await callStripe(key, STRIPE_API, params);
      res.status(201).json({ url: session.url });
    } catch (err) {
      console.error('Stripe checkout failed:', err instanceof Error ? err.message : err);
      res.status(502).json({ error: 'Не удалось открыть страницу оплаты Stripe.' });
    }
  });

  app.get('/api/payments/status', async (req: Request, res: Response) => {
    const key = getTestKey();
    const sessionId = String(req.query.session_id || '');
    if (!key || !/^cs_test_[A-Za-z0-9]+$/.test(sessionId)) {
      res.status(400).json({ error: 'Платёж не найден.' });
      return;
    }
    try {
      const session = await callStripe(key, `${STRIPE_API}/${sessionId}`);
      res.json({
        paid: session.payment_status === 'paid',
        amountKgs: (session.amount_total || 0) / 100,
        bookingCode: session.metadata?.booking_code || '',
      });
    } catch (err) {
      console.error('Stripe status failed:', err instanceof Error ? err.message : err);
      res.status(502).json({ error: 'Не удалось проверить платёж.' });
    }
  });
}
