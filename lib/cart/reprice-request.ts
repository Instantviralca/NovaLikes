import type { AppliedCoupon, CartItem, CartState, CartTotals } from '@/types/cart';

export type CartRepriceSuccess = {
  ok: true;
  items: CartItem[];
  coupon: AppliedCoupon | null;
  totals: CartTotals;
  currency: CartState['currency'];
};

export type CartRepriceFailure = {
  ok: false;
  error?: string;
};

export type CartRepriceResponse = CartRepriceSuccess | CartRepriceFailure;

export async function requestCartReprice(input: {
  items: CartItem[];
  coupon: AppliedCoupon | null;
  currency: CartState['currency'];
}): Promise<CartRepriceResponse> {
  const response = await fetch('/api/cart/reprice', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return (await response.json()) as CartRepriceResponse;
}