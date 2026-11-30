import type { ReactNode } from 'react';

import { SiteLayout } from '@/components/layout/site-layout';
import { SiteJsonLd } from '@/components/seo/site-json-ld';
import { DEFAULT_LOCALE } from '@/lib/i18n/config';
import { loadUi } from '@/lib/i18n/content/load';

type LegalLayoutProps = {
  children: ReactNode;
};

export default function LegalLayout({ children }: LegalLayoutProps) {
  const ui = loadUi(DEFAULT_LOCALE);
  return (
    <>
      <SiteJsonLd />
      <SiteLayout locale={DEFAULT_LOCALE} market={null} ui={ui}>
        {children}
      </SiteLayout>
    </>
  );
}
