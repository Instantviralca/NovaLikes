/**
 * SEO recovery: 30 crawlable URLs excluded from index + XML sitemap.
 */

import { describe, expect, it } from 'vitest';

import { CORE_SERVICE_SLUGS } from '@/lib/i18n/config';
import { getDiscoverableTags } from '@/lib/learn/taxonomy';
import {
  isPublicPathIndexable,
  robotsPolicyForPublicPath,
} from '@/lib/seo/indexability';
import { buildSitemapEntries } from '@/lib/seo/sitemap';
import { absoluteUrl } from '@/lib/seo/metadata/canonical';

describe('SEO excluded URL inventory', () => {
  const sitemapUrls = new Set(buildSitemapEntries().map((entry) => entry.url));

  const caAuServicePaths = [
    ...CORE_SERVICE_SLUGS.flatMap((slug) => [
      `/ca/${slug}`,
      `/au/${slug}`,
    ]),
  ];

  const tagPaths = getDiscoverableTags().map((tag) => `/learn/tag/${tag.slug}`);

  const excluded = [...caAuServicePaths, ...tagPaths];

  it('lists exactly 30 excluded public paths', () => {
    expect(caAuServicePaths).toHaveLength(20);
    expect(tagPaths.length).toBe(10);
    expect(excluded).toHaveLength(30);
  });

  it('keeps excluded paths out of the XML sitemap and noindex,follow', () => {
    for (const path of excluded) {
      expect(isPublicPathIndexable(path)).toBe(false);
      const robots = robotsPolicyForPublicPath(path);
      expect(robots.index).toBe(false);
      expect(robots.follow).toBe(true);
      expect(sitemapUrls.has(absoluteUrl(path))).toBe(false);
    }
  });

  it('keeps UK market services indexable and in the sitemap', () => {
    for (const slug of CORE_SERVICE_SLUGS) {
      const path = `/uk/${slug}`;
      expect(isPublicPathIndexable(path)).toBe(true);
      expect(sitemapUrls.has(absoluteUrl(path))).toBe(true);
    }
  });
});