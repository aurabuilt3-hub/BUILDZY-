import type { IncomingMessage, ServerResponse } from 'http';
import crypto from 'crypto';

interface WebhookBody {
  event: string;
  payload?: {
    payment?: {
      entity?: {
        id: string;
        order_id: string;
        amount: number;
        currency: string;
        status: string;
        method: string;
        notes?: Record<string, string>;
      };
    };
    refund?: {
      entity?: {
        id: string;
        payment_id: string;
        amount: number;
        status: string;
      };
    };
  };
}

const processedWebhookIds = new Set<string>();

/**
 * Verifies Razorpay HMAC-SHA256 signature
 */
export function verifyRazorpaySignature(
  rawBody: string,
  signature: string,
  secret: string
): boolean {
  if (!signature || !secret) return false;
  try {
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex');
    return crypto.timingSafeEqual(
      Buffer.from(signature, 'utf8'),
      Buffer.from(expectedSignature, 'utf8')
    );
  } catch {
    return false;
  }
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Razorpay-Signature');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed', allowed: ['POST'] }));
    return;
  }

  const chunks: Buffer[] = [];
  req.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
  
  req.on('end', () => {
    const rawBody = Buffer.concat(chunks).toString('utf8');
    const signature = (req.headers['x-razorpay-signature'] as string) || '';
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

    // In production with webhook secret configured, enforce cryptographic signature
    if (webhookSecret && !verifyRazorpaySignature(rawBody, signature, webhookSecret)) {
      res.statusCode = 401;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Invalid webhook cryptographic signature' }));
      return;
    }

    let parsed: WebhookBody;
    try {
      parsed = JSON.parse(rawBody || '{}');
    } catch {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Malformed JSON payload' }));
      return;
    }

    const eventId = (req.headers['x-razorpay-event-id'] as string) || parsed.payload?.payment?.entity?.id || '';

    // Idempotency: Prevent processing same webhook twice
    if (eventId && processedWebhookIds.has(eventId)) {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ received: true, note: 'Duplicate event ignored' }));
      return;
    }
    if (eventId) processedWebhookIds.add(eventId);

    const eventName = parsed.event || 'unknown';

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        received: true,
        event: eventName,
        status: 'processed',
        timestamp: new Date().toISOString(),
      })
    );
  });
}
