/**
 * Live crawl against production build (`npm run build && npm run start`):
 *   $env:SITEMAP_CRAWL_BASE_URL='http://127.0.0.1:3000'
 *   npm test -- lib/seo/__tests__/sitemap-live-crawl.test.ts
 */

import { describe, expect, it } from 'vitest';

import { CORE_SERVICE_SLUGS } from '@/lib/i18n/config';
import { getDiscoverableTags } from '@/lib/learn/taxonomy';
import { buildSitemapEntries } from '@/lib/seo/sitemap';
import { pathnameFromSitemapUrl } from '@/lib/seo/sitemap/groups';

const BASE = process.env.SITEMAP_CRAWL_BASE_URL?.replace(/\/$/, '');
const USER_AGENTS = [
  'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
];

const describeLive = BASE ? describe : describe.skip;

function extractCanonical(html: string): string | null {
  const match =
    html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i) ??
    html.match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["']canonical["']/i);
  return match?.[1] ?? null;
}

function extractRobotsMeta(html: string): string | null {
  const match = html.match(
    /<meta[^>]+name=["']robots["'][^>]+content=["']([^"']+)["']/i,
  );
  return match?.[1]?.toLowerCase() ?? null;
}

function extractTitle(html: string): string | null {
  const match = html.match(/<title[^>]*>([^<]*)<\/title>/i);
  return match?.[1]?.trim() ?? null;
}

function extractH1(html: string): string | null {
  const match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  if (!match?.[1]) return null;
  return match[1].replace(/<[^>]+>/g, '').trim() || null;
}

async function crawlOne(
  canonicalUrl: string,
  pathname: string,
  ua: string,
): Promise<string | null> {
  const url = `${BASE}${pathname}`;
  const response = await fetch(url, {
    headers: { 'User-Agent': ua, Accept: 'text/html' },
    redirect: 'manual',
  });

  if (response.status !== 200) {
    return `${ua} ${url}: expected 200, got ${response.status}`;
  }

  const xRobots = response.headers.get('x-robots-tag')?.toLowerCase() ?? '';
  if (xRobots.includes('noindex')) {
    return `${ua} ${url}: x-robots-tag ${xRobots}`;
  }

  const html = await response.text();
  const robotsMeta = extractRobotsMeta(html);
  if (robotsMeta?.includes('noindex')) {
    return `${ua} ${url}: meta robots ${robotsMeta}`;
  }

  const canonical = extractCanonical(html);
  if (canonical !== canonicalUrl) {
    return `${ua} ${url}: canonical ${canonical ?? 'missing'} !== ${canonicalUrl}`;
  }

  if (!ua.includes('Mobile')) {
    if (!extractTitle(html)) return `${ua} ${url}: missing <title>`;
    if (!extractH1(html)) return `${ua} ${url}: missing <h1>`;
  }

  return null;
}

describeLive('Live sitemap crawl (production-like server)', () => {
  it(
    'crawls every eligible sitemap URL for desktop and mobile Googlebot',
    async () => {
      const entries = buildSitemapEntries();
      expect(entries.length).toBe(254);

      const jobs: Array<() => Promise<string | null>> = [];
      for (const entry of entries) {
        const pathname = pathnameFromSitemapUrl(entry.url);
        for (const ua of USER_AGENTS) {
          jobs.push(() => crawlOne(entry.url, pathname, ua));
        }
      }

      const concurrency = 8;
      const failures: string[] = [];
      let index = 0;

      async function worker(): Promise<void> {
        while (index < jobs.length) {
          const job = jobs[index++]!;
          const err = await job();
          if (err) failures.push(err);
        }
      }

      await Promise.all(Array.from({ length: concurrency }, () => worker()));

      if (failures.length > 0) {
        console.error(
          `Sitemap crawl failures (${failures.length}/${jobs.length} checks):\n${failures.slice(0, 40).join('\n')}`,
        );
      }

      expect(failures).toEqual([]);
    },
    900_000,
  );

  it(
    'verifies excluded URLs are live, noindex,follow, and absent from sitemap',
    async () => {
      const sitemapUrls = new Set(buildSitemapEntries().map((entry) => entry.url));
      const tagPaths = getDiscoverableTags().map((tag) => `/learn/tag/${tag.slug}`);
      const excluded = [
        ...CORE_SERVICE_SLUGS.flatMap((slug) => [`/ca/${slug}`, `/au/${slug}`]),
        ...tagPaths,
      ];
      expect(excluded).toHaveLength(30);

      const failures: string[] = [];
      for (const path of excluded) {
        const url = `${BASE}${path}`;
        const response = await fetch(url, {
          headers: {
            'User-Agent': USER_AGENTS[0],
            Accept: 'text/html',
          },
          redirect: 'manual',
        });
        if (response.status !== 200) {
          failures.push(`${url}: expected 200, got ${response.status}`);
          continue;
        }
        const xRobots = response.headers.get('x-robots-tag')?.toLowerCase() ?? '';
        const html = await response.text();
        const robotsMeta = extractRobotsMeta(html) ?? '';
        const robots = `${xRobots} ${robotsMeta}`;
        if (!robots.includes('noindex') || !robots.includes('follow')) {
          failures.push(`${url}: expected noindex,follow, got ${robots.trim() || 'missing'}`);
        }
        if (sitemapUrls.has(`https://novalikes.com${path}`)) {
          failures.push(`${url}: unexpectedly listed in sitemap`);
        }
      }
      expect(failures).toEqual([]);
    },
    120_000,
  );
});