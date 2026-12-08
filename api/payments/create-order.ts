import type { IncomingMessage, ServerResponse } from 'http';

interface CreateOrderBody {
  amountINR: number;
  milestoneId: string;
  projectId: string;
  customerId: string;
  idempotencyKey?: string;
  notes?: Record<string, string>;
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

  req.on('end', async () => {
    try {
      const body: CreateOrderBody = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');

      if (!body.amountINR || body.amountINR <= 0) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Invalid or missing amountINR' }));
        return;
      }

      if (!body.milestoneId || !body.projectId) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'milestoneId and projectId are required' }));
        return;
      }

      const keyId = process.env.RAZORPAY_KEY_ID;
      const keySecret = process.env.RAZORPAY_KEY_SECRET;
      const isLive = Boolean(keyId && keySecret);

      if (isLive && keyId && keySecret) {
        // Production Razorpay API integration
        // Razorpay expects amount in paise (1 INR = 100 paise)
        const amountPaise = Math.round(body.amountINR * 100);
        const authHeader = 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64');

        try {
          const rzpResponse = await fetch('https://api.razorpay.com/v1/orders', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: authHeader,
            },
            body: JSON.stringify({
              amount: amountPaise,
              currency: 'INR',
              receipt: `rcpt_${body.milestoneId.slice(0, 10)}_${Date.now().toString(36)}`,
              notes: {
                projectId: body.projectId,
                milestoneId: body.milestoneId,
                customerId: body.customerId || 'anonymous',
                ...body.notes,
              },
            }),
          });

          if (!rzpResponse.ok) {
            const errData = await rzpResponse.json();
            res.statusCode = 502;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Razorpay order creation failed', details: errData }));
            return;
          }

          const rzpOrder = await rzpResponse.json();
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              orderId: rzpOrder.id,
              keyId: keyId,
              amountINR: body.amountINR,
              amountPaise,
              currency: 'INR',
              isLiveGateway: true,
              gateway: 'razorpay',
              receipt: rzpOrder.receipt,
            })
          );
          return;
        } catch (apiErr: any) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Gateway communication error', message: apiErr.message }));
          return;
        }
      }

      // Test / Sandbox Mode Fallback
      const mockOrderId = `order_test_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          orderId: mockOrderId,
          keyId: keyId || 'rzp_test_placeholder_key',
          amountINR: body.amountINR,
          amountPaise: Math.round(body.amountINR * 100),
          currency: 'INR',
          isLiveGateway: false,
          gateway: 'razorpay_test_mode',
          receipt: `rcpt_${body.milestoneId.slice(0, 10)}_${Date.now().toString(36)}`,
          notice: 'TEST MODE: No real debit will occur. Provide RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET for live transactions.',
        })
      );
    } catch {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Malformed JSON payload' }));
    }
  });
}
