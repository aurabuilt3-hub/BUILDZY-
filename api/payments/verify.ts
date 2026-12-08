import type { IncomingMessage, ServerResponse } from 'http';
import crypto from 'crypto';

interface VerifyPaymentBody {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  milestoneId: string;
  projectId: string;
  amountINR?: number;
}

const verifiedPayments = new Set<string>();

/**
 * Validates Razorpay payment signature server-side
 */
export function verifyPaymentSignature(
  orderId: string,
  paymentId: string,
  signature: string,
  secret: string
): boolean {
  if (!orderId || !paymentId || !signature || !secret) return false;
  try {
    const text = `${orderId}|${paymentId}`;
    const expected = crypto.createHmac('sha256', secret).update(text).digest('hex');
    return crypto.timingSafeEqual(Buffer.from(signature, 'utf8'), Buffer.from(expected, 'utf8'));
  } catch {
    return false;
  }
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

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
    try {
      const body: VerifyPaymentBody = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');

      if (!body.razorpay_order_id || !body.razorpay_payment_id) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Missing order_id or payment_id' }));
        return;
      }

      // Idempotency: Prevent crediting same payment multiple times
      if (verifiedPayments.has(body.razorpay_payment_id)) {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            verified: true,
            status: 'already_processed',
            paymentId: body.razorpay_payment_id,
            milestoneId: body.milestoneId,
            message: 'Payment was already verified and credited previously.',
          })
        );
        return;
      }

      const keySecret = process.env.RAZORPAY_KEY_SECRET;

      if (keySecret) {
        const isValid = verifyPaymentSignature(
          body.razorpay_order_id,
          body.razorpay_payment_id,
          body.razorpay_signature,
          keySecret
        );

        if (!isValid) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ verified: false, error: 'Cryptographic signature mismatch' }));
          return;
        }
      }

      // Mark payment as credited
      verifiedPayments.add(body.razorpay_payment_id);

      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          verified: true,
          status: 'success',
          paymentId: body.razorpay_payment_id,
          orderId: body.razorpay_order_id,
          milestoneId: body.milestoneId,
          projectId: body.projectId,
          escrowStatus: 'held_in_vault',
          timestamp: new Date().toISOString(),
          notice: keySecret ? 'Live payment verified and logged.' : 'Test mode payment simulated successfully.',
        })
      );
    } catch {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Malformed JSON payload' }));
    }
  });
}
