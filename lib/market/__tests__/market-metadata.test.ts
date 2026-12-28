import { describe, expect, it } from 'vitest';

import { buildMarketMetadata, marketServiceMetadata } from '@/lib/market/metadata';

describe('market metadata (per-market indexability)', () => {
  it('keeps market home hreflang including en-GB, en-CA and en-AU', () => {
    const m = buildMarketMetadata({
      market: 'uk',
      pathname: '/',
      title: 'T',
      description: 'D',
    });
    const langs = m.alternates?.languages as Record<string, string> | undefined;
    expect(langs?.['en-GB']).toMatch(/\/uk\/?$/);
    expect(langs?.['en-CA']).toMatch(/\/ca\/?$/);
    expect(langs?.['en-AU']).toMatch(/\/au\/?$/);
  });

  it('indexes UK services with en-GB hreflang only among geo alternates', () => {
    const m = marketServiceMetadata('uk', 'buy-instagram-followers', 'T', 'D');
    expect(m.robots).toMatchObject({
      index: true,
      follow: true,
      googleBot: { index: true, follow: true },
    });
    const langs = m.alternates?.languages as Record<string, string> | undefined;
    expect(langs?.['en-GB']).toMatch(/\/uk\/buy-instagram-followers$/);
    expect(langs?.['en-CA']).toBeUndefined();
    expect(langs?.['en-AU']).toBeUndefined();
    expect(langs?.en).toBeTruthy();
  });

  it('noindexes CA/AU services with follow and omits geo hreflang', () => {
    const ca = marketServiceMetadata('ca', 'buy-instagram-followers', 'T', 'D');
    expect(ca.robots).toMatchObject({
      index: false,
      follow: true,
      googleBot: { index: false, follow: true },
    });
    const langs = ca.alternates?.languages as Record<string, string> | undefined;
    expect(langs?.['en-CA']).toBeUndefined();
    expect(langs?.['en-GB']).toMatch(/\/uk\/buy-instagram-followers$/);
    expect(langs?.en).toBeTruthy();
  });
});