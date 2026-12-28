/**
 * Per-market indexability for geo URLs — SEO recovery Dec 2026.
 * UK service pages stay indexable; CA/AU service pages are noindex,follow;
 * all primary-market homepages stay indexable.
 */

import type { Market } from '@/lib/market/config';
import { isCoreServiceSlug } from '@/lib/i18n/config';

/** Whether `/uk|/ca|/au` + core path should be indexed and listed in the XML sitemap. */
export function isMarketGeoPathIndexable(market: Market, barePath: string): boolean {
  const path = barePath === '' ? '/' : barePath;
  if (path === '/') {
    return market === 'uk' || market === 'ca' || market === 'au';
  }
  if (path.startsWith('/buy-')) {
    const slug = path.slice(1);
    if (!isCoreServiceSlug(slug)) return false;
    if (market === 'uk') return true;
    if (market === 'ca' || market === 'au') return false;
  }
  return false;
}

/** Whether this market variant should appear in hreflang alternates for `barePath`. */
export function isMarketGeoPathInHreflang(market: Market, barePath: string): boolean {
  return isMarketGeoPathIndexable(market, barePath);
}

/** HTML robots for market geo pages (live URLs, including noindex service pages). */
export function robotsForMarketGeoPath(
  market: Market,
  barePath: string,
): { index: boolean; follow: boolean } {
  if (!isMarketGeoPathIndexable(market, barePath)) {
    if (
      (market === 'ca' || market === 'au') &&
      barePath.startsWith('/buy-')
    ) {
      return { index: false, follow: true };
    }
    return { index: false, follow: false };
  }
  return { index: true, follow: true };
}