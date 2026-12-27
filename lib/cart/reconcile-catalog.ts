/**
 * Align cart lines with hydrated catalog (admin overrides) before checkout.
 */

import 'server-only';

import { calculateCartTotals } from '@/lib/cart/utils';
import { hydrateCoupons } from '@/lib/catalog/coupons-store';
import { ensureCatalogHydrated } from '@/lib/catalog/package-overrides-store';
import { findPackage } from '@/lib/pricing/resolve';
import { validateCheckoutPricing } from '@/lib/orders/pricing';
import type { AppliedCoupon, CartItem, CartState, CartTotals } from '@/types/cart';
import type { PricingPackage } from '@/types/pricing';

function alignCartItemWithPackage(item: CartItem, pkg: PricingPackage): CartItem {
  return {
    ...item,
    serviceId: pkg.serviceId,
    serviceSlug: pkg.serviceSlug,
    packageTitle: pkg.title,
    quantity: pkg.quantity,
    quantityLabel: pkg.quantityLabel,
    unitPrice: pkg.price,
    currency: pkg.currency,
    deliveryTime: pkg.deliveryTime || item.deliveryTime,
  };
}

export type ReconcileCartResult = {
  items: CartItem[];
  coupon: AppliedCoupon | null;
  totals: CartTotals;
  currency: CartState['currency'];
};

export async function reconcileCartWithCatalog(input: {
  items: CartItem[];
  coupon: AppliedCoupon | null;
  currency: CartState['currency'];
}): Promise<ReconcileCartResult> {
  if (!input.items.length) {
    throw new Error('Cart is empty.');
  }

  await Promise.all([ensureCatalogHydrated(), hydrateCoupons()]);

  const aligned: CartItem[] = [];
  for (const item of input.items) {
    const pkg = findPackage(item.packageId);
    if (!pkg || !pkg.active) {
      throw new Error(`Invalid or inactive package: ${item.packageId}`);
    }
    aligned.push(alignCartItemWithPackage(item, pkg));
  }

  const currency = aligned[0]?.currency ?? input.currency;
  const couponCode = input.coupon?.code?.trim() || undefined;

  let pricing: ReturnType<typeof validateCheckoutPricing>;
  try {
    pricing = validateCheckoutPricing({ items: aligned, couponCode });
  } catch (error) {
    if (!couponCode) throw error;
    pricing = validateCheckoutPricing({ items: aligned });
  }

  const pricedById = new Map(pricing.items.map((line) => [line.id, line]));
  const items = aligned.map((item) => {
    const priced = pricedById.get(item.id);
    if (!priced) return item;
    return {
      ...item,
      unitPrice: priced.unitPrice,
      quantity: priced.quantity,
      quantityLabel: priced.quantityLabel,
      packageTitle: priced.packageTitle,
      serviceName: priced.serviceName,
      currency: priced.currency,
      deliveryTime: priced.deliveryTime ?? item.deliveryTime,
    };
  });

  let coupon: AppliedCoupon | null = null;
  if (pricing.couponCode && pricing.discount.amount > 0 && input.coupon) {
    coupon = {
      code: pricing.couponCode,
      discountType: input.coupon.discountType,
      value: input.coupon.value,
      discountAmount: pricing.discount.amount,
    };
  }

  const totals = calculateCartTotals(items, coupon, currency);

  return { items, coupon, totals, currency };
}