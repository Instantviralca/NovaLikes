/**
 * WooCommerce Remote Payment provider — `payment_website/?ro=1` redirect.
 */

import { getSiteUrlPath } from '@/lib/config/hosts';
import {
  computeLineTotal,
  normalizeLineQuantity,
} from '@/lib/orders/line-quantity';
import {
  buildRemotePaymentCreateBody,
  formatMajorAmount,
  isTrustedPaymentRedirectUrl,
  serverEndpoint,
  type RemotePaymentLineItem,
} from '@/lib/payments/remote-payment-protocol';
import {
  getPaymentWebsiteUrl,
  getRemotePaymentProductName,
  getRemotePaymentSharedSecret,
} from '@/lib/settings/site-settings';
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
): RemotePaymentLineItem[] {
  if (items && items.length > 0) {
    return items.map((item) => {
      const lineQuantity = normalizeLineQuantity(item.lineQuantity);
      const lineTotalMinor = computeLineTotal(item.unitPrice, lineQuantity);
      return {
        product_id: item.packageId || item.serviceId,
        name: item.packageTitle || item.serviceName,
        qty: lineQuantity,
        line_total: formatMajorAmount(lineTotalMinor),
      };
    });
  }

  return [
    {
      product_id: fallback.orderId,
      name: fallback.description ?? `Order ${fallback.orderId}`,
      qty: 1,
      line_total: formatMajorAmount(fallback.amountMinor),
    },
  ];
}

function buildItems(input: CreatePaymentInput): RemotePaymentLineItem[] {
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
    const [paymentWebsite, sharedSecret, productName] = await Promise.all([
      getPaymentWebsiteUrl(),
      getRemotePaymentSharedSecret(),
      getRemotePaymentProductName(),
    ]);

    if (!paymentWebsite) {
      throw new Error(
        'Payment server URL is not configured. Set it in Admin → Settings.',
      );
    }
    if (sharedSecret.trim().length < 16) {
      throw new Error(
        'Remote payment shared secret is not configured. Set it in Admin → Settings.',
      );
    }

    const body = buildRemotePaymentCreateBody({
      callbackUrl: getSiteUrlPath('/api/webhooks/remote-payment'),
      returnUrl: input.successUrl,
      cancelUrl: input.cancelUrl,
      orderId: input.orderId,
      amountMajor: formatMajorAmount(input.amount.amount),
      currency: input.amount.currency,
      productName,
      items: buildItems(input),
      sharedSecret,
    });

    const response = await fetch(serverEndpoint(paymentWebsite, 'ro'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'text/plain, */*',
      },
      body: new URLSearchParams(body),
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