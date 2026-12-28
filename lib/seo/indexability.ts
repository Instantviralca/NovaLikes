/**
 * Single source of truth for public HTML indexability, hreflang alternates, and sitemap inclusion.
 * Metadata (layout/generateMetadata), middleware X-Robots-Tag, and sitemap builders must align here.
 */

import { SITEMAP_EXCLUSION_PREFIXES } from '@/data/seo/sitemap-routes';
import { isApprovedServiceSlug } from '@/data/linking/approved-services';
import { getActiveAuthors } from '@/lib/authors/getters';
import { getPublishedLearnArticleRecords } from '@/data/learn/articles';
import {
  isCoreLocalizedPath,
  isEnglishOnlyLearnPath,
  isLocalizedLocale,
} from '@/lib/i18n/config';
import { parseLocalePath } from '@/lib/i18n/paths';
import {
  isMarket,
  isMarketCorePath,
  isPrimaryMarket,
  type Market,
} from '@/lib/market/config';
import {
  isMarketGeoPathIndexable,
  robotsForMarketGeoPath,
} from '@/lib/market/indexability-policy';
import {
  getBareCorePath,
  hreflangMapWithMarket,
  parseMarketPath,
} from '@/lib/market/paths';
import { normalizeCanonicalPath } from '@/lib/seo/metadata/canonical';
import { getMetadataByRoute } from '@/lib/seo/metadata/getters';
import type { SeoRobotsPolicy } from '@/types/seo-metadata';

function isExcludedPrefix(route: string): boolean {
  const normalized = normalizeCanonicalPath(route);
  return SITEMAP_EXCLUSION_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`),
  );
}

function registryAllowsIndex(path: string): boolean {
  const meta = getMetadataByRoute(path);
  if (!meta || !meta.active) return false;
  return meta.indexable && meta.robots.index;
}

function isEnglishLearnPathIndexable(path: string): boolean {
  if (path === '/learn') return registryAllowsIndex('/learn');
  if (path.startsWith('/learn/tag/')) {
    return false;
  }
  if (path.startsWith('/learn/')) {
    if (registryAllowsIndex(path)) return true;
    const slug = path.slice('/learn/'.length);
    const article = getPublishedLearnArticleRecords().find((row) => row.slug === slug);
    return Boolean(article && article.seo?.noindex !== true);
  }
  if (path === '/authors' || path.startsWith('/authors/')) {
    if (getPublishedLearnArticleRecords().length === 0) return false;
    if (path === '/authors') return true;
    const slug = path.slice('/authors/'.length);
    const author = getActiveAuthors().find((row) => row.slug === slug);
    return Boolean(author && author.articleCount > 0);
  }
  return false;
}

/** Whether default-English (unprefixed) public marketing URL should be indexed. */
export function isEnglishPublicPathIndexable(pathname: string): boolean {
  const path = normalizeCanonicalPath(pathname);
  if (path === '/') return true;
  if (isExcludedPrefix(path)) return false;

  if (path.startsWith('/buy-')) {
    return isApprovedServiceSlug(path.slice(1)) && registryAllowsIndex(path);
  }

  if (path.startsWith('/learn') || path.startsWith('/authors')) {
    return isEnglishLearnPathIndexable(path);
  }

  return registryAllowsIndex(path);
}

/**
 * Whether a public pathname should be indexed and appear in the XML sitemap.
 */
export function isPublicPathIndexable(pathname: string): boolean {
  const path = normalizeCanonicalPath(pathname);
  if (isExcludedPrefix(path)) return false;

  const marketParsed = parseMarketPath(path);
  if (marketParsed.market && isMarket(marketParsed.market)) {
    if (!isMarketCorePath(marketParsed.pathname)) return false;
    if (!isPrimaryMarket(marketParsed.market)) return false;
    return isMarketGeoPathIndexable(
      marketParsed.market as Market,
      marketParsed.pathname,
    );
  }

  const localeParsed = parseLocalePath(path);
  if (isLocalizedLocale(localeParsed.locale)) {
    if (!isCoreLocalizedPath(localeParsed.pathname)) return false;
    if (isEnglishOnlyLearnPath(localeParsed.pathname)) return false;
    return isEnglishPublicPathIndexable(localeParsed.pathname);
  }

  return isEnglishPublicPathIndexable(path);
}

/** Learn tag archives: crawlable, not indexed. */
export function isLearnTagArchivePath(pathname: string): boolean {
  const path = normalizeCanonicalPath(pathname);
  return path.startsWith('/learn/tag/') && path.length > '/learn/tag/'.length;
}

/** Robots policy for HTML metadata and crawl audits. */
export function robotsPolicyForPublicPath(pathname: string): SeoRobotsPolicy {
  const path = normalizeCanonicalPath(pathname);

  if (isLearnTagArchivePath(path)) {
    return { index: false, follow: true };
  }

  const marketParsed = parseMarketPath(path);
  if (marketParsed.market && isPrimaryMarket(marketParsed.market)) {
    const geoRobots = robotsForMarketGeoPath(
      marketParsed.market as Market,
      marketParsed.pathname,
    );
    if (!geoRobots.index) {
      return { index: false, follow: geoRobots.follow };
    }
  }

  if (!isPublicPathIndexable(pathname)) {
    return { index: false, follow: false };
  }

  const meta = getMetadataByRoute(path);
  if (meta?.robots) return meta.robots;
  return { index: true, follow: true };
}

/** Hreflang alternates: only indexable targets, reciprocal-safe set. */
export function indexableHreflangAlternates(pathname: string): Record<string, string> {
  const bare = getBareCorePath(pathname);

  if (!isCoreLocalizedPath(bare) || isEnglishOnlyLearnPath(bare)) {
    return {};
  }

  const raw = hreflangMapWithMarket(bare);
  const filtered: Record<string, string> = {};
  for (const [code, href] of Object.entries(raw)) {
    if (isPublicPathIndexable(href)) {
      filtered[code] = href;
    }
  }
  return filtered;
}

export function shouldEmitHreflangOnPath(pathname: string): boolean {
  return Object.keys(indexableHreflangAlternates(pathname)).length > 0;
}