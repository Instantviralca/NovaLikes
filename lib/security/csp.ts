/**
 * Content-Security-Policy inventory for NovaLikes.
 *
 * Status: Report-Only only.
 * CSP ENFORCEMENT REQUIRES BROWSER PRODUCTION OBSERVATION — do not flip to
 * Content-Security-Policy without live violation review (GTM/GA/Clarity when enabled,
 * Next inline scripts).
 *
 * Checkout uses full-page redirect to the remote payment server (no embedded PSP iframes).
 */

export const CONTENT_SECURITY_POLICY_REPORT_ONLY = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "form-action 'self'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://www.clarity.ms https://scripts.clarity.ms",
  "connect-src 'self' https://www.google-analytics.com https://www.googletagmanager.com https://region1.google-analytics.com https://www.clarity.ms https://*.clarity.ms https://vitals.vercel-insights.com",
  "frame-src 'self'",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
].join('; ');

/** Legacy export — remote checkout no longer embeds third-party PSP frames on-site. */
export const CSP_REQUIRED_MOLLIE_TOKENS = [] as const;