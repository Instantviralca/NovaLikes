/**
 * WooCommerce Remote Payment Client v1.0.3 — collector `?ro=1`.
 * POST fields: callback_url, return_url, order_id, items[n][product_id|name|qty|price].
 * No shared secret, amount, currency, product_name, or items_json.
 *
 * Paid authority: server callback with order_id (same as wc-api/processremotepayment).
 */

export const REMOTE_PAYMENT_DEFAULT_SERVER_URL = 'https://carrycubes.com';

export type WooRemotePaymentLineItem = {
  product_id: string | number;
  name: string;
  qty: number;
  /** Unit price in major currency units (Woo: subtotal / qty). */
  price: string;
};

export type WooRemotePaymentCreateInput = {
  callbackUrl: string;
  returnUrl: string;
  orderId: string;
  items: WooRemotePaymentLineItem[];
};

/** @deprecated Use WooRemotePaymentLineItem */
export type RemotePaymentLineItem = WooRemotePaymentLineItem;

export function sanitizePaymentServerUrl(value: string): string {
  const trimmed = value.trim().replace(/\/$/, '');
  if (!trimmed) return '';
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    return '';
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
  const path =
    parsed.pathname && parsed.pathname !== '/'
      ? `/${parsed.pathname.replace(/^\/+|\/+$/g, '')}`
      : '';
  return `${parsed.protocol}//${parsed.host}${path}`;
}

export function serverEndpoint(serverUrl: string, key: string): string {
  const base = sanitizePaymentServerUrl(serverUrl);
  if (!base) throw new Error('Payment server URL is invalid.');
  const url = new URL(base.endsWith('/') ? base : `${base}/`);
  url.searchParams.set(key, '1');
  return url.toString();
}

export function formatMajorAmount(amountMinor: number): string {
  return (amountMinor / 100).toFixed(2);
}

/** PHP http_build_query shape for nested items[]. */
export function encodeWooRemotePaymentPostBody(input: WooRemotePaymentCreateInput): string {
  const params = new URLSearchParams();
  params.append('callback_url', input.callbackUrl);
  params.append('return_url', input.returnUrl);
  params.append('order_id', input.orderId);

  input.items.forEach((item, index) => {
    const qty = item.qty < 1 ? 1 : item.qty;
    const unitMajor = Number(item.price);
    const price =
      Number.isFinite(unitMajor) && unitMajor > 0
        ? unitMajor.toFixed(2)
        : item.price;
    params.append(`items[${index}][product_id]`, String(item.product_id));
    params.append(`items[${index}][name]`, item.name);
    params.append(`items[${index}][qty]`, String(qty));
    params.append(`items[${index}][price]`, price);
  });

  return params.toString();
}

/** Flat map for tests / debugging (nested keys as bracket notation). */
export function buildRemotePaymentCreateBody(
  input: WooRemotePaymentCreateInput,
): Record<string, string> {
  const encoded = encodeWooRemotePaymentPostBody(input);
  return Object.fromEntries(new URLSearchParams(encoded));
}

/** Only the configured payment collection server host (no third-party PSP hosts). */
export function isTrustedPaymentRedirectUrl(
  redirectUrl: string,
  paymentServerUrl: string,
): boolean {
  let parsed: URL;
  try {
    parsed = new URL(redirectUrl.trim());
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
  if (parsed.username || parsed.password) return false;

  const server = sanitizePaymentServerUrl(paymentServerUrl);
  if (!server) return false;
  try {
    const serverHost = new URL(server).hostname.toLowerCase();
    return parsed.hostname.toLowerCase() === serverHost;
  } catch {
    return false;
  }
}