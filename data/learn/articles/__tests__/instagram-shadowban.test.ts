import { describe, expect, it } from 'vitest';

import { INSTAGRAM_SHADOWBAN_ARTICLE as article } from '@/data/learn/articles/instagram-shadowban';
import { getPublishedLearnArticleBySlug } from '@/data/learn/articles';
import { isPublicLiveArticle } from '@/lib/learn/editorial/status';
import { getIndexableArticles } from '@/lib/learn/article-seo';
import { buildSitemapEntries } from '@/lib/seo/sitemap/build';
import {
  calculateReadingTime,
  getPublishedArticleBySlug,
  prepareArticleForRender,
} from '@/lib/learn/article';

describe('Instagram shadowban', () => {
  it('is published and indexable with its real publication date', () => {
    expect(article.slug).toBe('instagram-shadowban');
    expect(article.status).toBe('published');
    expect(article.publishedAt).toBe('2027-01-01T00:00:00.000Z');
    expect(isPublicLiveArticle(article)).toBe(true);
    expect(getPublishedLearnArticleBySlug(article.slug)?.slug).toBe(article.slug);
    expect(getIndexableArticles().some((item) => item.slug === article.slug)).toBe(true);
  });

  it('answers first and covers Account Status, fixes and duration', () => {
    expect(article.seo.keywords?.[0]).toBe('instagram shadowban');
    expect(article.seo.description.length).toBeLessThanOrEqual(160);
    expect(article.blocks[0].type).toBe('paragraph');
    expect(article.content).toContain('Account Status');
    expect(article.suppressContextualLinks).toBe(true);
    expect(article.hideServicePromotions).toBe(true);
    expect(article.content).toContain('rolling 30-day period');
    expect(article.faqs).toHaveLength(4);
  });

  it('links related Instagram guides and keeps commercial links out of the body', () => {
    const links = article.blocks.flatMap((block) =>
      block.type === 'paragraph' ? (block.inlineLinks ?? []) : [],
    );
    expect(links.filter((link) => link.href.startsWith('/buy-'))).toEqual([]);
    for (const href of [
      '/learn/how-instagram-algorithm-works',
      '/learn/why-instagram-followers-drop',
      '/learn/public-vs-private-instagram-account',
    ]) {
      expect(links.some((link) => link.href === href), href).toBe(true);
    }
    for (const block of article.blocks) {
      if (block.type !== 'paragraph') continue;
      for (const link of block.inlineLinks ?? []) {
        expect(block.text.includes(link.label), `${block.id}: ${link.label}`).toBe(true);
      }
    }
  });

  it('does not auto-link NovaLikes or bare Instagram phrases in the body', () => {
    const publicArticle = getPublishedArticleBySlug(article.slug)!;
    const { blocks } = prepareArticleForRender(publicArticle);
    const paragraphs = blocks.filter((block) => block.type === 'paragraph');
    const autoNova = paragraphs.some(
      (block) =>
        block.type === 'paragraph' &&
        (block.inlineLinks ?? []).some((link) => link.href === '/'),
    );
    expect(autoNova).toBe(false);
    const autoIgAlgo = paragraphs.some(
      (block) =>
        block.type === 'paragraph' &&
        (block.inlineLinks ?? []).some(
          (link) => link.href === '/learn/how-instagram-algorithm-works' && link.label === 'Instagram',
        ),
    );
    expect(autoIgAlgo).toBe(false);
  });

  it('is in the English sitemap only and has a local featured image', () => {
    const urls = buildSitemapEntries().map((entry) => entry.url);
    expect(urls).toContain('https://novalikes.com/learn/instagram-shadowban');
    expect(urls.some((url) => url.includes('/es/learn/instagram-shadowban'))).toBe(false);
    expect(article.featuredImage?.src).toBe(
      '/assets/images/learn/instagram-shadowban/featured-account-status-2027.jpg',
    );
    expect(article.readingTime).toBe(calculateReadingTime(article.blocks));
  });
});