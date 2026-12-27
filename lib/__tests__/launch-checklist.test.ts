/**
 * Launch checklist verification suite — smoke assertions for critical surfaces.
 */

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { APPROVED_SERVICE_SLUGS } from '@/data/linking/approved-services';
import { getServiceBySlug } from '@/data/services';
import { routes } from '@/config/routes';

const root = process.cwd();

function pageExists(...parts: string[]) {
  return existsSync(path.join(root, ...parts));
}

describe('Launch checklist surfaces', () => {
  it('has homepage, FAQ, contact, learn, cart, checkout, track, order-success', () => {
    expect(pageExists('app/(marketing)/(site)/page.tsx')).toBe(true);
    expect(pageExists('app/(marketing)/(site)/faq/page.tsx')).toBe(true);
    expect(pageExists('app/(marketing)/(site)/contact/page.tsx')).toBe(true);
    expect(pageExists('app/(learn)/learn/page.tsx')).toBe(true);
    expect(pageExists('app/(commerce)/(storefront)/cart/page.tsx')).toBe(true);
    expect(pageExists('app/(commerce)/(checkout-flow)/checkout/page.tsx')).toBe(true);
    expect(pageExists('app/(commerce)/(storefront)/order-success/page.tsx')).toBe(true);
    expect(pageExists('app/(marketing)/(site)/track-order/page.tsx')).toBe(true);
    expect(routes.orderSuccess).toBe('/order-success');
  });

  it('registers all 10 approved service pages via dynamic slug route', () => {
    expect(APPROVED_SERVICE_SLUGS).toHaveLength(10);
    expect(pageExists('app/(marketing)/(site)/[slug]/page.tsx')).toBe(true);
    for (const slug of APPROVED_SERVICE_SLUGS) {
      expect(getServiceBySlug(slug)).toBeTruthy();
    }
  });

  it('has admin dashboard + login and API routes for auth/checkout/contact/track', () => {
    expect(pageExists('app/(admin)/admin/dashboard/page.tsx')).toBe(true);
    expect(pageExists('app/(admin)/admin/login/page.tsx')).toBe(true);
    expect(pageExists('middleware.ts')).toBe(true);
    expect(pageExists('app/api/admin/login/route.ts')).toBe(true);
    expect(pageExists('app/api/checkout/place-order/route.ts')).toBe(true);
    expect(pageExists('app/api/contact/route.ts')).toBe(true);
    expect(pageExists('app/api/orders/track/route.ts')).toBe(true);
    expect(pageExists('app/api/webhooks/remote-payment/route.ts')).toBe(true);
    expect(pageExists('instrumentation.ts')).toBe(true);
    expect(pageExists('drizzle/0001_init.sql')).toBe(true);
    expect(pageExists('app/sitemap.xml/route.ts')).toBe(true);
    expect(pageExists('app/sitemaps/[group]/route.ts')).toBe(true);
    expect(pageExists('app/sitemap.xsl/route.ts')).toBe(true);
    expect(pageExists('app/robots.ts')).toBe(true);
  });

  it('enables responsive + image optimization basics in next config', () => {
    const config = readFileSync(path.join(root, 'next.config.ts'), 'utf8');
    expect(config).toContain('images');
    expect(config).toContain('compress');
    expect(config).toContain('headers');
  });
});
