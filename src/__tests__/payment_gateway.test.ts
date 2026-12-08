import { describe, it, expect } from 'vitest';
import { 
  createMilestonePaymentOrder, 
  authorizeMilestonePayout,
  isLivePaymentGatewayConfigured 
} from '../services/paymentProviderService';
import { verifyRazorpaySignature } from '../../api/payments/webhook';
import crypto from 'crypto';

describe('Payment Gateway Abstraction & Milestone Security', () => {
  it('correctly reports live vs demo mode when credentials absent', () => {
    // In test environment without VITE_RAZORPAY_KEY_ID, should report demo
    expect(isLivePaymentGatewayConfigured()).toBe(false);
  });

  it('creates milestone order with demo classification and legal notice', async () => {
    const intent = {
      projectId: 'proj-test-1',
      milestoneId: 'm-1',
      milestoneTitle: 'Foundation Casting',
      payerUserId: 'usr-customer-1',
      contractorUserId: 'usr-contractor-1',
      amountINR: 150000,
      currency: 'INR' as const,
      platformFeeINR: 1500,
      taxAmountINR: 27000,
      idempotencyKey: `idem_test_${Date.now()}_1`,
    };

    const result = await createMilestonePaymentOrder(intent);
    expect(result.amountINR).toBe(150000);
    expect(result.currency).toBe('INR');
    expect(result.status).toBe('demo_record');
    expect(result.gateway).toBe('demo_vault');
    expect(result.isLiveGateway).toBe(false);
    expect(result.legalNotice).toContain('DEMO ESCROW RECORD');
  });

  it('rejects duplicate payment orders with same idempotency key', async () => {
    const key = `duplicate_test_key_${Date.now()}`;
    const intent = {
      projectId: 'proj-test-2',
      milestoneId: 'm-2',
      milestoneTitle: 'Plinth Beam',
      payerUserId: 'usr-cust-2',
      contractorUserId: 'usr-pro-2',
      amountINR: 80000,
      currency: 'INR' as const,
      platformFeeINR: 800,
      taxAmountINR: 14400,
      idempotencyKey: key,
    };

    const first = await createMilestonePaymentOrder(intent);
    expect(first.status).toBe('demo_record');

    // Second call with identical key must throw duplicate error
    await expect(createMilestonePaymentOrder(intent)).rejects.toThrow(/Duplicate payment request detected/);
  });

  it('STRICT SECURITY RULE: blocks contractor from self-authorizing escrow payout', () => {
    const payoutReq = {
      projectId: 'proj-test-3',
      milestoneId: 'm-3',
      approverUserId: 'usr-contractor-9',
      approverRole: 'contractor' as const,
      contractorId: 'usr-contractor-9',
      amountINR: 250000,
      completionEvidenceUrls: ['https://example.com/cube-test.pdf'],
    };

    const outcome = authorizeMilestonePayout(payoutReq);
    expect(outcome.success).toBe(false);
    expect(outcome.message).toContain('SECURITY VIOLATION');
  });

  it('allows customer or admin to authorize payout when evidence is attached', () => {
    const customerReq = {
      projectId: 'proj-test-4',
      milestoneId: 'm-4',
      approverUserId: 'usr-customer-10',
      approverRole: 'customer' as const,
      contractorId: 'usr-contractor-1',
      amountINR: 120000,
      completionEvidenceUrls: ['https://example.com/site-photo-1.jpg', 'https://example.com/cube-test-28day.pdf'],
    };

    const outcome = authorizeMilestonePayout(customerReq);
    expect(outcome.success).toBe(true);
    expect(outcome.releasedAmountINR).toBe(120000);
  });

  it('verifies HMAC-SHA256 signature for legitimate webhooks and rejects invalid ones', () => {
    const secret = 'super_secret_webhook_key_12345';
    const payload = JSON.stringify({ event: 'payment.captured', amount: 50000 });
    const validSignature = crypto.createHmac('sha256', secret).update(payload).digest('hex');

    expect(verifyRazorpaySignature(payload, validSignature, secret)).toBe(true);
    expect(verifyRazorpaySignature(payload, 'tampered_signature_hex_value_here', secret)).toBe(false);
    expect(verifyRazorpaySignature(payload, validSignature, 'wrong_secret')).toBe(false);
  });
});
