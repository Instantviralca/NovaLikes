import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';

import { SiteLayout } from '@/components/layout/site-layout';
import { HtmlLang } from '@/components/i18n/html-lang';
import { DEFAULT_LOCALE } from '@/lib/i18n/config';
import { loadUi } from '@/lib/i18n/content/load';
import { isMarket, type Market } from '@/lib/market/config';

type GeoMarketLayoutProps = {
  children: ReactNode;
  params: Promise<{ market: string }>;
};

export default async function GeoMarketLayout({ children, params }: GeoMarketLayoutProps) {
  const { market: raw } = await params;
  if (!isMarket(raw)) notFound();
  const market = raw as Market;
  const ui = loadUi(DEFAULT_LOCALE);

  return (
    <SiteLayout locale={DEFAULT_LOCALE} market={market} ui={ui}>
      <HtmlLang locale={DEFAULT_LOCALE} />
      {children}
    </SiteLayout>
  );
}