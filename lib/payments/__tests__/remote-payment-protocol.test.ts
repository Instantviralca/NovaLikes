import { describe, expect, it } from 'vitest';

import {
  buildRemotePaymentCreateBody,
  encodeWooRemotePaymentPostBody,
  formatMajorAmount,
  isTrustedPaymentRedirectUrl,
  sanitizePaymentServerUrl,
  serverEndpoint,
} from '@/lib/payments/remote-payment-protocol';

describe('remote payment protocol (Woo v1.0.3)', () => {
  it('sanitizes server URLs and builds ?ro=1 endpoints', () => {
    expect(sanitizePaymentServerUrl('https://carrycubes.com/')).toBe('https://carrycubes.com');
    expect(serverEndpoint('https://carrycubes.com', 'ro')).toBe('https://carrycubes.com/?ro=1');
  });

  it('formats major amounts', () => {
    expect(formatMajorAmount(999)).toBe('9.99');
  });

  it('encodes only Woo client POST fields', () => {
    const encoded = encodeWooRemotePaymentPostBody({
      callbackUrl: 'https://novalikes.com/api/webhooks/remote-payment',
      returnUrl: 'https://novalikes.com/order-success',
      orderId: '1001',
      items: [
        {
          product_id: 'pkg',
          name: 'Followers',
          qty: 2,
          price: '9.99',
        },
      ],
    });

    const params = new URLSearchParams(encoded);
    expect(params.get('callback_url')).toContain('/api/webhooks/remote-payment');
    expect(params.get('return_url')).toContain('order-success');
    expect(params.get('order_id')).toBe('1001');
    expect(params.get('items[0][product_id]')).toBe('pkg');
    expect(params.get('items[0][name]')).toBe('Followers');
    expect(params.get('items[0][qty]')).toBe('2');
    expect(params.get('items[0][price]')).toBe('9.99');
    expect(params.get('amount')).toBeNull();
    expect(params.get('currency')).toBeNull();
    expect(params.get('product_name')).toBeNull();
    expect(params.get('items_json')).toBeNull();
    expect(params.get('signature')).toBeNull();
  });

  it('buildRemotePaymentCreateBody flattens bracket keys', () => {
    const body = buildRemotePaymentCreateBody({
      callbackUrl: 'https://novalikes.com/cb',
      returnUrl: 'https://novalikes.com/ok',
      orderId: '42',
      items: [{ product_id: 1, name: 'X', qty: 1, price: '1.00' }],
    });
    expect(body.order_id).toBe('42');
    expect(body['items[0][price]']).toBe('1.00');
  });

  it('trusts only the configured collector host', () => {
    const server = 'https://carrycubes.com';
    expect(
      isTrustedPaymentRedirectUrl('https://carrycubes.com/?rop=12&rt=token', server),
    ).toBe(true);
    expect(isTrustedPaymentRedirectUrl('https://evil.example/phish', server)).toBe(false);
  });
});