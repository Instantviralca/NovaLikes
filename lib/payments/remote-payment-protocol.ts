/**
 * WooCommerce Remote Payment Client protocol — collector `?ro=1`.
 * Default: simple POST (Woo client v1 style, no HMAC).
 * Optional: signed create + callback when a shared secret (16+ chars) is configured.
 *
 * Paid authority remains the server callback webhook — never the browser return URL.
 */

import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const REMOTE_PAYMENT_DEFAULT_SERVER_URL = 'https://carrycubes.com';
export const REMOTE_PAYMENT_DEFAULT_PRODUCT_NAME = 'Cubes';

export type RemotePaymentLineItem = {
  product_id: string | number;
  name: string;
  qty: number;
  line_total: string;
};

export type RemotePaymentCreatePayload = {
  callbackUrl: string;
  returnUrl: string;
  cancelUrl: string;
  orderId: string;
  amountMajor: string;
  currency: string;
  productName: string;
  items: RemotePaymentLineItem[];
  /** When omitted or shorter than 16 chars, request is sent without signature fields. */
  sharedSecret?: string;
  requestTs?: number;
  requestNonce?: string;
};

export function isRemotePaymentSigningEnabled(sharedSecret?: string): boolean {
  return (sharedSecret ?? '').trim().length >= 16;
}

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

export function buildRemotePaymentSignaturePayload(input: {
  orderId: string;
  requestTs: number;
  requestNonce: string;
  callbackUrl: string;
  returnUrl: string;
  cancelUrl: string;
  amountMajor: string;
  currency: string;
  productName: string;
  itemsJson: string;
}): string {
  return [
    String(input.orderId),
    String(input.requestTs),
    String(input.requestNonce),
    String(input.callbackUrl),
    String(input.returnUrl),
    String(input.cancelUrl),
    String(input.amountMajor),
    String(input.currency),
    String(input.productName),
    createHash('sha256').update(input.itemsJson).digest('hex'),
  ].join('|');
}

export function signRemotePaymentPayload(payload: string, sharedSecret: string): string {
  return createHmac('sha256', sharedSecret).update(payload).digest('hex');
}

export function buildRemotePaymentCreateBody(
  input: RemotePaymentCreatePayload,
): Record<string, string> {
  const currency = input.currency.toUpperCase();
  const itemsJson = JSON.stringify(input.items);

  const base: Record<string, string> = {
    callback_url: input.callbackUrl,
    return_url: input.returnUrl,
    cancel_url: input.cancelUrl,
    order_id: input.orderId,
    amount: input.amountMajor,
    currency,
    product_name: input.productName,
    items_json: itemsJson,
  };

  if (!isRemotePaymentSigningEnabled(input.sharedSecret)) {
    return base;
  }

  const secret = input.sharedSecret!.trim();
  const requestTs = input.requestTs ?? Math.floor(Date.now() / 1000);
  const requestNonce = input.requestNonce ?? randomBytes(12).toString('hex');
  const signaturePayload = buildRemotePaymentSignaturePayload({
    orderId: input.orderId,
    requestTs,
    requestNonce,
    callbackUrl: input.callbackUrl,
    returnUrl: input.returnUrl,
    cancelUrl: input.cancelUrl,
    amountMajor: input.amountMajor,
    currency,
    productName: input.productName,
    itemsJson,
  });

  return {
    ...base,
    request_ts: String(requestTs),
    request_nonce: requestNonce,
    signature: signRemotePaymentPayload(signaturePayload, secret),
  };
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

export function verifyRemotePaymentCallbackSignature(input: {
  orderId: string;
  txnId: string;
  price: string;
  currency: string;
  callbackTs: number;
  signature: string;
  sharedSecret: string;
}): boolean {
  if (!input.signature || input.sharedSecret.length < 16) return false;
  const expected = signRemotePaymentPayload(
    [input.orderId, input.txnId, input.price, input.currency, String(input.callbackTs)].join('|'),
    input.sharedSecret,
  );
  try {
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(input.signature, 'utf8');
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function isCallbackTimestampFresh(
  callbackTs: number,
  nowSec = Math.floor(Date.now() / 1000),
): boolean {
  return callbackTs >= nowSec - 900 && callbackTs <= nowSec + 300;
}

export function isCollectorTestModeFlag(value: unknown): boolean {
  if (value === true) return true;
  if (typeof value === 'number') return value === 1;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    return normalized === 'true' || normalized === '1' || normalized === 'yes';
  }
  return false;
}

export function readCollectorTestMode(
  fields: Map<string, string> | Record<string, unknown>,
): boolean {
  const get = (key: string): unknown => {
    if (fields instanceof Map) return fields.get(key);
    return fields[key];
  };
  return (
    isCollectorTestModeFlag(get('testmode')) ||
    isCollectorTestModeFlag(get('test_mode')) ||
    isCollectorTestModeFlag(get('testMode'))
  );
}

export class RemotePaymentTestModeRejectedError extends Error {
  readonly code = 'remote_payment_testmode_rejected' as const;

  constructor(context: string) {
    super(`Collector testmode is not accepted in production (${context}).`);
    this.name = 'RemotePaymentTestModeRejectedError';
  }
}

export function assertNoCollectorTestModeInProduction(
  testmode: boolean,
  context: string,
): void {
  if (process.env.NODE_ENV !== 'production') return;
  if (!testmode) return;
  console.error('[remote-payment] rejected testmode payload in production', { context });
  throw new RemotePaymentTestModeRejectedError(context);
}