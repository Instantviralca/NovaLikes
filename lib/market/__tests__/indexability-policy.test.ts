import { describe, expect, it } from 'vitest';

import { CORE_SERVICE_SLUGS } from '@/lib/i18n/config';
import {
  isMarketGeoPathIndexable,
  isMarketGeoPathInHreflang,
  robotsForMarketGeoPath,
} from '@/lib/market/indexability-policy';

describe('per-market geo indexability', () => {
  it('indexes all primary market homepages', () => {
    for (const market of ['uk', 'ca', 'au'] as const) {
      expect(isMarketGeoPathIndexable(market, '/')).toBe(true);
      expect(isMarketGeoPathInHreflang(market, '/')).toBe(true);
    }
  });

  it('indexes UK service pages only', () => {
    for (const slug of CORE_SERVICE_SLUGS) {
      const path = `/${slug}`;
      expect(isMarketGeoPathIndexable('uk', path)).toBe(true);
      expect(isMarketGeoPathIndexable('ca', path)).toBe(false);
      expect(isMarketGeoPathIndexable('au', path)).toBe(false);
    }
  });

  it('uses noindex, follow for CA/AU service pages', () => {
    const robots = robotsForMarketGeoPath('ca', '/buy-instagram-followers');
    expect(robots).toEqual({ index: false, follow: true });
  });

  it('omits CA/AU services from hreflang but keeps UK service alternates', () => {
    expect(isMarketGeoPathInHreflang('uk', '/buy-instagram-followers')).toBe(true);
    expect(isMarketGeoPathInHreflang('ca', '/buy-instagram-followers')).toBe(false);
    expect(isMarketGeoPathInHreflang('au', '/buy-instagram-followers')).toBe(false);
  });
});