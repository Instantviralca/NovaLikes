import { NextResponse } from 'next/server';

import { reconcileCartWithCatalog } from '@/lib/cart/reconcile-catalog';
import { deserializeCart } from '@/lib/cart/utils';
import { publicApiErrorMessage } from '@/lib/http/public-error';
import {
  clientIpFromRequestHeaders,
  consumePublicRouteLimit,
  rateLimitResponse,
} from '@/lib/http/rate-limit';
import type { CartItem, CartState } from '@/types/cart';

export const runtime = 'nodejs';

/** Sync cart unit prices and totals with the live catalog (admin overrides). */
export async function POST(request: Request) {
  const limited = consumePublicRouteLimit('cartReprice', clientIpFromRequestHeaders(request.headers));
  if (!limited.allowed) return rateLimitResponse(limited.retryAfterSec);

  try {
    const body = (await request.json()) as {
      items?: CartItem[];
      coupon?: CartState['coupon'];
      currency?: CartState['currency'];
      cart?: CartState;
    };

    const fromCart = body.cart ? deserializeCart(JSON.stringify(body.cart)) : null;
    const items = fromCart?.items ?? body.items ?? [];
    const coupon = fromCart?.coupon ?? body.coupon ?? null;
    const currency = fromCart?.currency ?? body.currency ?? 'USD';

    if (!items.length) {
      return NextResponse.json({ ok: false, error: 'Cart is empty.' }, { status: 400 });
    }

    const reconciled = await reconcileCartWithCatalog({ items, coupon, currency });

    return NextResponse.json({
      ok: true,
      items: reconciled.items,
      coupon: reconciled.coupon,
      totals: reconciled.totals,
      currency: reconciled.currency,
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: publicApiErrorMessage(error, 'Unable to refresh cart pricing.'),
      },
      { status: 400 },
    );
  }
}