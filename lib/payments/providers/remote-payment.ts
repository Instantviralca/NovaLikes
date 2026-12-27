/**
 * WooCommerce Remote Payment Client v1.0.3 — `payment_website/?ro=1` redirect.
 */

import { getSiteUrlPath } from '@/lib/config/hosts';
import { normalizeLineQuantity } from '@/lib/orders/line-quantity';
import {
  encodeWooRemotePaymentPostBody,
  formatMajorAmount,
  isTrustedPaymentRedirectUrl,
  serverEndpoint,
  type WooRemotePaymentLineItem,
} from '@/lib/payments/remote-payment-protocol';
import { getPaymentWebsiteUrl } from '@/lib/settings/site-settings';
import type { CartItem } from '@/types/cart';
import type {
  CancelPaymentInput,
  CreatePaymentInput,
  CreatePaymentResult,
  PaymentProvider,
  VerifyPaymentInput,
  VerifyPaymentResult,
} from '@/types/payment';

export function buildRemotePaymentItems(
  items: CartItem[] | undefined,
  fallback: { orderId: string; amountMinor: number; description?: string },
): WooRemotePaymentLineItem[] {
  if (items && items.length > 0) {
    return items.map((item) => {
      const qty = normalizeLineQuantity(item.lineQuantity);
      const safeQty = qty < 1 ? 1 : qty;
      return {
        product_id: item.packageId || item.serviceId,
        name: item.packageTitle || item.serviceName,
        qty: safeQty,
        price: formatMajorAmount(item.unitPrice),
      };
    });
  }

  return [
    {
      product_id: fallback.orderId,
      name: fallback.description ?? `Order ${fallback.orderId}`,
      qty: 1,
      price: formatMajorAmount(fallback.amountMinor),
    },
  ];
}

function buildItems(input: CreatePaymentInput): WooRemotePaymentLineItem[] {
  return buildRemotePaymentItems(input.payload?.items, {
    orderId: input.orderId,
    amountMinor: input.amount.amount,
    description: input.description,
  });
}

export const remotePaymentProvider: PaymentProvider = {
  id: 'remote-payment',
  displayName: 'Credit / Debit Card',

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const paymentWebsite = await getPaymentWebsiteUrl();

    if (!paymentWebsite) {
      throw new Error(
        'Payment server URL is not configured. Set it in Admin → Settings.',
      );
    }

    const lines = buildItems(input);
    if (
      !lines.length ||
      lines.every((line) => !Number.isFinite(Number(line.price)) || Number(line.price) < 0.01)
    ) {
      throw new Error(
        'Order has no billable line items for the payment server (check package prices).',
      );
    }

    const postBody = encodeWooRemotePaymentPostBody({
      callbackUrl: getSiteUrlPath('/api/webhooks/remote-payment'),
      returnUrl: input.successUrl,
      orderId: input.orderId,
      items: lines,
    });

    const response = await fetch(serverEndpoint(paymentWebsite, 'ro'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'text/plain, */*',
      },
      body: postBody,
      signal: AbortSignal.timeout(90_000),
    });

    if (!response.ok) {
      const detail = (await response.text()).trim().slice(0, 240);
      throw new Error(
        detail
          ? `Remote payment server returned HTTP ${response.status}: ${detail}`
          : `Remote payment server returned HTTP ${response.status}.`,
      );
    }

    const redirectUrl = (await response.text()).trim();
    if (!redirectUrl || !/^https?:\/\//i.test(redirectUrl)) {
      throw new Error('Remote payment server did not return a valid redirect URL.');
    }
    if (!isTrustedPaymentRedirectUrl(redirectUrl, paymentWebsite)) {
      throw new Error('Remote payment server returned an untrusted redirect URL.');
    }

    return {
      paymentId: `remote_${input.orderId}`,
      status: 'pending',
      provider: 'remote-payment',
      redirectUrl,
    };
  },

  async verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentResult> {
    return {
      paymentId: input.paymentId,
      status: 'pending',
      providerReference: input.paymentId,
    };
  },

  async cancelPayment(_input: CancelPaymentInput) {
    return { status: 'cancelled' as const };
  },
};