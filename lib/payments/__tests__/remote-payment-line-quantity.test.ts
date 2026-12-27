/**
 * Woo Remote Payment v1.0.3 items: qty + unit price (subtotal/qty), not line_total JSON.
 */

import { describe, expect, it } from 'vitest';

import { cartLinesMatch, createCartItemId, getCartLineQuantity } from '@/lib/cart/utils';
import { normalizeLineQuantity } from '@/lib/orders/line-quantity';
import { validateCheckoutPricing } from '@/lib/orders/pricing';
import {
  buildRemotePaymentCreateBody,
  formatMajorAmount,
} from '@/lib/payments/remote-payment-protocol';
import { buildRemotePaymentItems } from '@/lib/payments/providers/remote-payment';
import type { CartItem } from '@/types/cart';

function cartItem(overrides: Partial<CartItem> = {}): CartItem {
  return {
    id: 'cart_1',
    packageId: 'ig-f-1000',
    serviceId: 'instagram-followers',
    serviceSlug: 'buy-instagram-followers',
    serviceName: 'Instagram Followers',
    platformId: 'instagram',
    packageTitle: '1000 Instagram Followers',
    quantity: 1000,
    quantityLabel: '1000 Instagram Followers',
    lineQuantity: 1,
    unitPrice: 999,
    currency: 'USD',
    deliveryTime: '',
    configuration: { username: '@example' },
    addedAt: new Date().toISOString(),
    ...overrides,
  };
}

function addToCart(items: CartItem[], incoming: Omit<CartItem, 'id' | 'addedAt'>): CartItem[] {
  const incomingQty = normalizeLineQuantity(incoming.lineQuantity);
  const matchIndex = items.findIndex((existing) => cartLinesMatch(existing, incoming));
  if (matchIndex >= 0) {
    return items.map((existing, index) =>
      index === matchIndex
        ? { ...existing, lineQuantity: getCartLineQuantity(existing) + incomingQty }
        : existing,
    );
  }
  return [
    ...items,
    {
      ...incoming,
      lineQuantity: incomingQty,
      id: createCartItemId(),
      addedAt: new Date().toISOString(),
    },
  ];
}

describe('Woo remote payment line items', () => {
  it('lineQuantity=1 produces qty=1 and unit price', () => {
    const items = buildRemotePaymentItems([cartItem({ lineQuantity: 1, unitPrice: 999 })], {
      orderId: '1001',
      amountMinor: 999,
    });
    expect(items).toEqual([
      {
        product_id: 'ig-f-1000',
        name: '1000 Instagram Followers',
        qty: 1,
        price: '9.99',
      },
    ]);
  });

  it('missing legacy lineQuantity behaves as qty=1', () => {
    const legacy = cartItem();
    delete legacy.lineQuantity;
    const items = buildRemotePaymentItems([legacy], {
      orderId: '1001',
      amountMinor: 999,
    });
    expect(items[0]?.qty).toBe(1);
    expect(items[0]?.price).toBe('9.99');
  });

  it('lineQuantity=3 repeats unit price 9.99 with qty 3', () => {
    const items = buildRemotePaymentItems(
      [cartItem({ lineQuantity: 3, unitPrice: 999 })],
      { orderId: '1001', amountMinor: 2997 },
    );
    expect(items[0]?.qty).toBe(3);
    expect(items[0]?.price).toBe('9.99');
  });

  it('two lines preserve independent quantities and unit prices', () => {
    const items = buildRemotePaymentItems(
      [
        cartItem({ lineQuantity: 3, unitPrice: 999 }),
        cartItem({
          id: 'cart_2',
          packageId: 'tt-v-hq-5000',
          serviceName: 'TikTok Views',
          packageTitle: '5000 High Quality TikTok Views',
          quantity: 5000,
          lineQuantity: 2,
          unitPrice: 699,
          configuration: { targetUrl: 'https://www.tiktok.com/@demo/video/1' },
        }),
      ],
      { orderId: '1001', amountMinor: 4395 },
    );
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ qty: 3, price: '9.99' });
    expect(items[1]).toMatchObject({ qty: 2, price: '6.99' });
  });

  it('POST body uses bracket items fields, not items_json', () => {
    const remoteItems = buildRemotePaymentItems(
      [cartItem({ lineQuantity: 3, unitPrice: 999 })],
      { orderId: '1001', amountMinor: 2997 },
    );
    const body = buildRemotePaymentCreateBody({
      callbackUrl: 'https://novalikes.com/api/webhooks/remote-payment',
      returnUrl: 'https://novalikes.com/order-success',
      orderId: '1001',
      items: remoteItems,
    });

    expect(body.order_id).toBe('1001');
    expect(body.items_json).toBeUndefined();
    expect(body['items[0][qty]']).toBe('3');
    expect(body['items[0][price]']).toBe('9.99');
  });

  it('charged amount stays authoritative order.total', () => {
    const priced = validateCheckoutPricing({
      items: [cartItem({ lineQuantity: 3, unitPrice: 1 })],
    });
    expect(priced.total.amount).toBe(priced.items[0]!.unitPrice * 3);
    const remoteItems = buildRemotePaymentItems(
      [cartItem({ lineQuantity: 3, unitPrice: priced.items[0]!.unitPrice })],
      { orderId: '1001', amountMinor: priced.total.amount },
    );
    expect(remoteItems[0]?.qty).toBe(3);
    expect(remoteItems[0]?.price).toBe(formatMajorAmount(priced.items[0]!.unitPrice));
  });
});

describe('cart merge lineQuantity regressions', () => {
  it('same package + same target: qty 2 + add once => qty 3', () => {
    let items = [cartItem({ lineQuantity: 2, configuration: { username: '@accountA' } })];
    items = addToCart(items, {
      ...cartItem({ configuration: { username: '@accountA' }, lineQuantity: 1 }),
    });
    expect(items).toHaveLength(1);
    expect(items[0]?.lineQuantity).toBe(3);
  });

  it('same package + different target stays separate lines', () => {
    let items = [cartItem({ lineQuantity: 2, configuration: { username: '@accountA' } })];
    items = addToCart(items, {
      ...cartItem({ configuration: { username: '@accountB' }, lineQuantity: 1 }),
    });
    expect(items).toHaveLength(2);
    expect(items[0]?.lineQuantity).toBe(2);
    expect(items[1]?.lineQuantity).toBe(1);
  });
});