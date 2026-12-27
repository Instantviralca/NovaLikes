import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { reconcileCartWithCatalog } from '@/lib/cart/reconcile-catalog';
import { setPackageOverridesMap } from '@/lib/catalog/package-overrides';
import { resetPackageOverridesCacheForTests } from '@/lib/catalog/package-overrides-store';
import { clearPersistenceSingletonForTests, useMemoryPersistenceForTests } from '@/lib/persistence';
import type { CartItem } from '@/types/cart';

function sampleItem(unitPrice: number): CartItem {
  return {
    id: 'cart_test_1',
    packageId: 'ig-f-1000',
    serviceId: 'instagram-followers',
    serviceSlug: 'buy-instagram-followers',
    serviceName: 'Instagram Followers',
    platformId: 'instagram',
    packageTitle: '1000 Instagram Followers',
    quantity: 1000,
    quantityLabel: '1000',
    lineQuantity: 1,
    unitPrice,
    currency: 'USD',
    deliveryTime: 'Gradual',
    configuration: { username: 'demo_user' },
    addedAt: new Date().toISOString(),
  };
}

beforeEach(() => {
  process.env.IV_PERSISTENCE = 'memory';
  clearPersistenceSingletonForTests();
  useMemoryPersistenceForTests();
  resetPackageOverridesCacheForTests();
});

afterEach(() => {
  resetPackageOverridesCacheForTests();
  clearPersistenceSingletonForTests();
});

describe('reconcileCartWithCatalog', () => {
  it('fixes stale client unitPrice so totals match server catalog', async () => {
    const result = await reconcileCartWithCatalog({
      items: [sampleItem(648)],
      coupon: null,
      currency: 'USD',
    });

    expect(result.items[0]?.unitPrice).toBe(1499);
    expect(result.totals.total.amount).toBe(1499);
  });

  it('applies admin price overrides from hydrated catalog', async () => {
    await resetPackageOverridesCacheForTests();
    setPackageOverridesMap({
      'ig-f-1000': {
        packageId: 'ig-f-1000',
        price: 648,
        updatedAt: new Date().toISOString(),
      },
    });

    const result = await reconcileCartWithCatalog({
      items: [sampleItem(1499)],
      coupon: null,
      currency: 'USD',
    });

    expect(result.items[0]?.unitPrice).toBe(648);
    expect(result.totals.total.amount).toBe(648);
  });
});