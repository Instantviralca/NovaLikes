/**
 * Regression: shared indexability, hreflang reciprocity, and sitemap hygiene (GSC Dec 2026).
 */

import { describe, expect, it } from 'vitest';

import { SEO_PRODUCTION_DOMAIN } from '@/config/seo';
import {
  indexableHreflangAlternates,
  isPublicPathIndexable,
  robotsPolicyForPublicPath,
} from '@/lib/seo/indexability';
import { buildCanonicalUrl } from '@/lib/seo/metadata/canonical';
import {
  assertSitemapPartitionComplete,
  buildSitemapEntries,
  findDuplicateSitemapUrls,
  findNoindexSitemapEntries,
  validateHreflangReciprocity,
  validateLastModified,
  validateSitemapCanonicals,
} from '@/lib/seo/sitemap';

describe('Shared public indexability', () => {
  it('normalizes production origin without path slash', () => {
    expect(buildCanonicalUrl('/')).toBe('https://novalikes.com');
    expect(SEO_PRODUCTION_DOMAIN).toBe('https://novalikes.com');
  });

  it('keeps commerce and admin routes non-indexable', () => {
    for (const path of ['/checkout', '/cart', '/admin', '/track-order', '/geo/uk']) {
      expect(isPublicPathIndexable(path)).toBe(false);
      expect(robotsPolicyForPublicPath(path).index).toBe(false);
    }
  });

  it('indexes primary market homepages and defers /us to redirect handling', () => {
    expect(isPublicPathIndexable('/uk')).toBe(true);
    expect(isPublicPathIndexable('/ca')).toBe(true);
    expect(isPublicPathIndexable('/us')).toBe(false);
    expect(isPublicPathIndexable('/us/buy-instagram-followers')).toBe(false);
  });

  it('indexes UK services but not CA/AU service pages', () => {
    expect(isPublicPathIndexable('/uk/buy-instagram-followers')).toBe(true);
    expect(isPublicPathIndexable('/ca/buy-instagram-followers')).toBe(false);
    expect(isPublicPathIndexable('/au/buy-instagram-followers')).toBe(false);
    expect(robotsPolicyForPublicPath('/ca/buy-instagram-followers')).toMatchObject({
      index: false,
      follow: true,
    });
  });

  it('noindexes Learn tag archives with follow', () => {
    expect(isPublicPathIndexable('/learn/tag/algorithm')).toBe(false);
    expect(robotsPolicyForPublicPath('/learn/tag/algorithm')).toMatchObject({
      index: false,
      follow: true,
    });
  });

  it('omits Learn from localized hreflang clusters', () => {
    expect(indexableHreflangAlternates('/learn')).toEqual({});
    expect(indexableHreflangAlternates('/learn/tiktok-seo')).toEqual({});
    expect(indexableHreflangAlternates('/buy-instagram-followers').en).toBe(
      '/buy-instagram-followers',
    );
    expect(indexableHreflangAlternates('/buy-instagram-followers')['pt-BR']).toBeTruthy();
  });
});

describe('Sitemap inventory audit (static)', () => {
  const entries = buildSitemapEntries();

  it('has no non-indexable URLs, canonical mismatches, or duplicate locs', () => {
    expect(findNoindexSitemapEntries(entries)).toEqual([]);
    expect(validateSitemapCanonicals(entries)).toEqual([]);
    expect(findDuplicateSitemapUrls(entries)).toEqual([]);
    expect(validateLastModified(entries)).toEqual([]);
  });

  it('keeps hreflang clusters reciprocal and indexable', () => {
    expect(validateHreflangReciprocity(entries)).toEqual([]);
  });

  it('partitions the full inventory across child sitemaps', () => {
    const report = assertSitemapPartitionComplete(entries);
    expect(report.ok).toBe(true);
    expect(report.total).toBe(254);
    expect(entries).toHaveLength(254);
  });
});