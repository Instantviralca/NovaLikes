import type { Metadata } from 'next';

import type { CoreServiceSlug } from '@/lib/i18n/config';
import { absoluteUrl, buildCanonicalUrl } from '@/lib/seo/metadata/canonical';
import { buildPageMetadata } from '@/lib/seo/metadata/build';
import { indexableHreflangAlternates } from '@/lib/seo/indexability';
import { getBareCorePath, localizeMarketHref } from '@/lib/market/paths';
import {
  isPrimaryMarket,
  MARKET_HREFLANG,
  MARKET_OG_LOCALE,
  type Market,
} from '@/lib/market/config';
import { robotsForMarketGeoPath } from '@/lib/market/indexability-policy';

export function buildMarketMetadata(options: {
  market: Market;
  pathname: string;
  title: string;
  description: string;
}): Metadata {
  const { market, pathname, title, description } = options;
  /**
   * Primary markets (uk/ca/au) self-canonicalize. `/us` redirects to root;
   * still render at their own URL but canonicalize to the root English page —
   * one indexed market avoids duplicate-content signals on a new domain.
   */
  const canonicalPath = isPrimaryMarket(market)
    ? localizeMarketHref(pathname, market)
    : pathname;
  const languages: Record<string, string> = {};
  for (const [code, path] of Object.entries(
    indexableHreflangAlternates(getBareCorePath(pathname)),
  )) {
    languages[code] = absoluteUrl(path);
  }

  const metadata = buildPageMetadata({
    title,
    description,
    path: canonicalPath,
    type: 'website',
    robots: { index: true, follow: true },
  });

  const { alternates, ...metadataWithoutAlternates } = metadata;
  void alternates;

  return {
    ...metadataWithoutAlternates,
    alternates: {
      canonical: buildCanonicalUrl(canonicalPath),
      languages,
    },
    openGraph: {
      ...(metadata.openGraph ?? {}),
      locale: MARKET_OG_LOCALE[market],
      url: buildCanonicalUrl(canonicalPath),
    },
    other: {
      language: MARKET_HREFLANG[market],
      'content-language': MARKET_HREFLANG[market],
    },
  };
}

export function marketServiceMetadata(
  market: Market,
  slug: CoreServiceSlug,
  title: string,
  description: string,
): Metadata {
  const base = buildMarketMetadata({
    market,
    pathname: `/${slug}`,
    title,
    description,
  });
  const geoRobots = robotsForMarketGeoPath(market, `/${slug}`);
  if (geoRobots.index) {
    return base;
  }
  return {
    ...base,
    robots: {
      index: false,
      follow: geoRobots.follow,
      googleBot: {
        index: false,
        follow: geoRobots.follow,
      },
    },
  };
}
