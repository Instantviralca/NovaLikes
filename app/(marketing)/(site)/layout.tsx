import type { ReactNode } from 'react';

import { SiteLayout } from '@/components/layout/site-layout';
import { DEFAULT_LOCALE } from '@/lib/i18n/config';
import { loadUi } from '@/lib/i18n/content/load';

type MarketingSiteLayoutProps = {
  children: ReactNode;
};

/** English storefront chrome — static (no cookies/headers) so pages can prerender. */
export default function MarketingSiteLayout({ children }: MarketingSiteLayoutProps) {
  const ui = loadUi(DEFAULT_LOCALE);
  return (
    <SiteLayout locale={DEFAULT_LOCALE} market={null} ui={ui}>
      {children}
    </SiteLayout>
  );
}