import { createHash, createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';

import {
  buildRemotePaymentCreateBody,
  buildRemotePaymentSignaturePayload,
  formatMajorAmount,
  isCallbackTimestampFresh,
  isTrustedPaymentRedirectUrl,
  sanitizePaymentServerUrl,
  serverEndpoint,
  signRemotePaymentPayload,
  verifyRemotePaymentCallbackSignature,
} from '@/lib/payments/remote-payment-protocol';

describe('remote payment protocol (Woo ?ro=1)', () => {
  it('sanitizes server URLs and builds ?ro=1 endpoints', () => {
    expect(sanitizePaymentServerUrl('https://carrycubes.com/')).toBe('https://carrycubes.com');
    expect(serverEndpoint('https://carrycubes.com', 'ro')).toBe('https://carrycubes.com/?ro=1');
  });

  it('formats major amounts', () => {
    expect(formatMajorAmount(999)).toBe('9.99');
  });

  it('builds unsigned create payloads when no shared secret', () => {
    const body = buildRemotePaymentCreateBody({
      callbackUrl: 'https://novalikes.com/api/webhooks/remote-payment',
      returnUrl: 'https://novalikes.com/order-success',
      cancelUrl: 'https://novalikes.com/checkout?cancelled=1',
      orderId: '1001',
      amountMajor: '9.99',
      currency: 'usd',
      productName: 'Cubes',
      items: [{ product_id: 'pkg', name: 'Followers', qty: 1, line_total: '9.99' }],
    });

    expect(body.signature).toBeUndefined();
    expect(body.request_ts).toBeUndefined();
    expect(body.order_id).toBe('1001');
    expect(body.amount).toBe('9.99');
  });

  it('builds signed create payloads when shared secret is set', () => {
    const body = buildRemotePaymentCreateBody({
      callbackUrl: 'https://novalikes.com/api/webhooks/remote-payment',
      returnUrl: 'https://novalikes.com/order-success',
      cancelUrl: 'https://novalikes.com/checkout?cancelled=1',
      orderId: '1001',
      amountMajor: '9.99',
      currency: 'usd',
      productName: 'Cubes',
      items: [{ product_id: 'pkg', name: 'Followers', qty: 1, line_total: '9.99' }],
      sharedSecret: 'abcdefghijklmnop',
      requestTs: 1700000000,
      requestNonce: 'nonce123',
    });

    expect(body.currency).toBe('USD');
    expect(body.order_id).toBe('1001');
    expect(body.product_name).toBe('Cubes');

    const itemsJson = body.items_json;
    const expectedPayload = buildRemotePaymentSignaturePayload({
      orderId: '1001',
      requestTs: 1700000000,
      requestNonce: 'nonce123',
      callbackUrl: body.callback_url,
      returnUrl: body.return_url,
      cancelUrl: body.cancel_url,
      amountMajor: '9.99',
      currency: 'USD',
      productName: 'Cubes',
      itemsJson,
    });
    expect(expectedPayload.split('|')).toHaveLength(10);
    expect(body.signature).toBe(signRemotePaymentPayload(expectedPayload, 'abcdefghijklmnop'));
    expect(createHash('sha256').update(itemsJson).digest('hex')).toHaveLength(64);
  });

  it('trusts only the configured collector host', () => {
    const server = 'https://carrycubes.com';
    expect(
      isTrustedPaymentRedirectUrl('https://carrycubes.com/?rop=12&rt=token', server),
    ).toBe(true);
    expect(isTrustedPaymentRedirectUrl('https://evil.example/phish', server)).toBe(false);
    expect(isTrustedPaymentRedirectUrl('javascript:alert(1)', server)).toBe(false);
  });

  it('verifies callback signatures and timestamp window', () => {
    const secret = 'abcdefghijklmnop';
    const callbackTs = Math.floor(Date.now() / 1000);
    const signature = createHmac('sha256', secret)
      .update(['1001', 'tr_abc', '9.99', 'USD', String(callbackTs)].join('|'))
      .digest('hex');

    expect(
      verifyRemotePaymentCallbackSignature({
        orderId: '1001',
        txnId: 'tr_abc',
        price: '9.99',
        currency: 'USD',
        callbackTs,
        signature,
        sharedSecret: secret,
      }),
    ).toBe(true);
    expect(isCallbackTimestampFresh(callbackTs)).toBe(true);
    expect(isCallbackTimestampFresh(callbackTs - 1000)).toBe(false);
  });
});