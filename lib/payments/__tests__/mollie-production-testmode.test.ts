/**
 * Woo remote payment webhook — production marks paid on order_id only.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/config/payments', async (importOriginal) => {
  const mod = await importOriginal<typeof import('@/config/payments')>();
  const paymentProviders = mod.paymentProviders.map((p) => {
    if (p.id === 'remote-payment') return { ...p, enabled: true };
    if (p.id === 'stripe') return { ...p, enabled: false };
    return p;
  });
  return {
    ...mod,
    paymentProviders,
    getEnabledPaymentProviders: () => paymentProviders.filter((p) => p.enabled),
  };
});

import { POST as remotePaymentWebhook } from '@/app/api/webhooks/remote-payment/route';
import { placeOrder } from '@/lib/orders/create';
import { toRemoteCollectorOrderId } from '@/lib/orders/public-number';
import { getOrderById, resetOrderStoreForTests } from '@/lib/orders/store';
import {
  clearPersistenceSingletonForTests,
  useMemoryPersistenceForTests,
} from '@/lib/persistence';

const prevEnv = { ...process.env };

function cartItem() {
  return {
    id: 'cart_1',
    packageId: 'ig-f-1000',
    serviceId: 'instagram-followers',
    serviceSlug: 'buy-instagram-followers',
    serviceName: 'Instagram Followers',
    platformId: 'instagram' as const,
    packageTitle: '1000 Instagram Followers',
    quantity: 1000,
    quantityLabel: '1000',
    unitPrice: 13.99,
    currency: 'USD' as const,
    deliveryTime: 'Gradual',
    configuration: { username: 'demo_user' },
    addedAt: new Date().toISOString(),
  };
}

async function createPendingOrder(email = 'buyer@example.com') {
  return placeOrder({
    customer: { email },
    paymentMethodId: 'remote-payment',
    termsAccepted: true,
    coupon: null,
    items: [cartItem()],
    idempotencyKey: `woo-${email}-${Date.now()}`,
  });
}

async function postWebhook(orderId: string) {
  return remotePaymentWebhook(
    new Request('http://localhost/api/webhooks/remote-payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ order_id: orderId }),
    }),
  );
}

beforeEach(() => {
  process.env.IV_PERSISTENCE = 'memory';
  clearPersistenceSingletonForTests();
  useMemoryPersistenceForTests();
  resetOrderStoreForTests();
});

afterEach(() => {
  vi.unstubAllEnvs();
  Object.assign(process.env, prevEnv);
  clearPersistenceSingletonForTests();
});

describe('Woo remote payment webhook', () => {
  it('marks order paid from order_id callback', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const order = await createPendingOrder();
    const response = await postWebhook(toRemoteCollectorOrderId(order.publicNumber!));
    expect(response.status).toBe(200);
    expect((await getOrderById(order.id))?.payment?.status).toBe('paid');
  });

  it('return URL alone does not mark paid', async () => {
    const order = await createPendingOrder();
    const refreshed = await getOrderById(order.id);
    expect(refreshed?.payment?.status ?? 'pending').not.toBe('paid');
    expect(refreshed?.status).toBe('pending');
  });
});