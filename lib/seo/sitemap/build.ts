/**
 * Build sitemap entries — Document 14.08.
 */

import type { MetadataRoute } from 'next';

import { CORE_SERVICE_SLUGS, LOCALIZED_LOCALES } from '@/lib/i18n/config';
import { COMPANY_PATHS, CORE_PATHS, LEGAL_PATHS, TOOL_PATHS } from '@/lib/i18n/core-paths';
import { localizeHref } from '@/lib/i18n/paths';
import { PRIMARY_MARKETS, type Market } from '@/lib/market/config';
import { isMarketGeoPathIndexable } from '@/lib/market/indexability-policy';
import { localizeMarketHref } from '@/lib/market/paths';
import { isCoreLocalizedPath, isEnglishOnlyLearnPath } from '@/lib/i18n/config';
import {
  indexableHreflangAlternates,
  isPublicPathIndexable,
} from '@/lib/seo/indexability';
import { getIndexableRoutes } from '@/lib/seo/sitemap/routes';
import { validateSitemapUrl } from '@/lib/seo/sitemap/validate-url';
import { absoluteUrl, normalizeCanonicalPath } from '@/lib/seo/metadata/canonical';

function sitemapLanguages(pathname: string): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const [code, href] of Object.entries(indexableHreflangAlternates(pathname))) {
    languages[code] = absoluteUrl(href);
  }
  return languages;
}

function pushIfIndexable(
  entries: MetadataRoute.Sitemap,
  options: {
    path: string;
    lastModified?: Date;
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
    priority: number;
    hreflangBarePath?: string;
  },
): void {
  const path = normalizeCanonicalPath(options.path);
  if (!isPublicPathIndexable(path)) return;

  const url = absoluteUrl(path);
  const validation = validateSitemapUrl(url);
  if (!validation.valid) return;

  const entry: MetadataRoute.Sitemap[number] = {
    url,
    changeFrequency: options.changeFrequency,
    priority: options.priority,
  };
  if (options.lastModified) {
    entry.lastModified = options.lastModified;
  }

  const bare = options.hreflangBarePath ?? getBarePathForHreflang(path);
  if (isCoreLocalizedPath(bare) && !isEnglishOnlyLearnPath(bare)) {
    const languages = sitemapLanguages(bare);
    if (Object.keys(languages).length > 0) {
      entry.alternates = { languages };
    }
  }

  entries.push(entry);
}

function getBarePathForHreflang(path: string): string {
  const normalized = normalizeCanonicalPath(path);
  for (const market of PRIMARY_MARKETS) {
    if (normalized === `/${market}`) return '/';
    if (normalized.startsWith(`/${market}/`)) {
      return normalized.slice(market.length + 1) || '/';
    }
  }
  for (const locale of LOCALIZED_LOCALES) {
    if (normalized === `/${locale}`) return '/';
    if (normalized.startsWith(`/${locale}/`)) {
      return normalized.slice(locale.length + 1) || '/';
    }
  }
  return normalized;
}

/**
 * Production sitemap entries from the shared indexable route registry.
 * lastModified comes from registry timestamps (not build time).
 */
export function buildSitemapEntries(): MetadataRoute.Sitemap {
  const routes = getIndexableRoutes();
  const entries: MetadataRoute.Sitemap = [];
  const lastModifiedByPath = new Map<string, Date>();

  for (const route of routes) {
    if (!isPublicPathIndexable(route.route)) continue;

    const validation = validateSitemapUrl(route.canonicalUrl);
    if (!validation.valid) {
      continue;
    }

    if (route.lastModified) {
      lastModifiedByPath.set(route.route, route.lastModified);
    }
    const path = normalizeCanonicalPath(route.route);
    const entry: MetadataRoute.Sitemap[number] = {
      url: route.canonicalUrl,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    };
    if (route.lastModified) {
      entry.lastModified = route.lastModified;
    }
    if (isCoreLocalizedPath(path) && !isEnglishOnlyLearnPath(path)) {
      const languages = sitemapLanguages(path);
      if (Object.keys(languages).length > 0) {
        entry.alternates = { languages };
      }
    }
    entries.push(entry);
  }

  const resolveStamp = (englishPath: string, fallback?: Date): Date | undefined => {
    const fromRegistry = lastModifiedByPath.get(englishPath);
    if (fromRegistry) return fromRegistry;
    return fallback;
  };

  const localizedFallback = lastModifiedByPath.get('/');

  for (const locale of LOCALIZED_LOCALES) {
    for (const path of CORE_PATHS) {
      const localizedPath = localizeHref(path, locale);
      pushIfIndexable(entries, {
        path: localizedPath,
        lastModified: resolveStamp(path, localizedFallback),
        changeFrequency: path === '/' ? 'weekly' : path === '/faq' ? 'monthly' : 'weekly',
        priority: path === '/' ? 0.95 : 0.8,
        hreflangBarePath: path,
      });
    }
    for (const path of TOOL_PATHS) {
      const localizedPath = localizeHref(path, locale);
      pushIfIndexable(entries, {
        path: localizedPath,
        lastModified: resolveStamp(path, localizedFallback),
        changeFrequency: 'weekly',
        priority: path === '/tools' ? 0.8 : 0.7,
        hreflangBarePath: path,
      });
    }
    for (const path of COMPANY_PATHS) {
      const localizedPath = localizeHref(path, locale);
      pushIfIndexable(entries, {
        path: localizedPath,
        lastModified: resolveStamp(path, localizedFallback),
        changeFrequency: 'monthly',
        priority: 0.6,
        hreflangBarePath: path,
      });
    }
    for (const path of LEGAL_PATHS) {
      const localizedPath = localizeHref(path, locale);
      pushIfIndexable(entries, {
        path: localizedPath,
        lastModified: resolveStamp(path, localizedFallback),
        changeFrequency: 'yearly',
        priority: 0.4,
        hreflangBarePath: path,
      });
    }
  }

  const marketFallback = lastModifiedByPath.get('/');

  for (const market of PRIMARY_MARKETS) {
    for (const corePath of ['/', ...CORE_SERVICE_SLUGS.map((slug) => `/${slug}`)] as const) {
      if (!isMarketGeoPathIndexable(market as Market, corePath)) {
        continue;
      }
      const marketPath = localizeMarketHref(corePath, market);
      pushIfIndexable(entries, {
        path: marketPath,
        lastModified: resolveStamp(corePath, marketFallback),
        changeFrequency: 'weekly',
        priority: corePath === '/' ? 0.9 : 0.75,
        hreflangBarePath: corePath,
      });
    }
  }

  return entries;
}