import type { ReactNode } from 'react';

import { SiteLayout } from '@/components/layout/site-layout';
import { DEFAULT_LOCALE } from '@/lib/i18n/config';
import { loadUi } from '@/lib/i18n/content/load';

type ToolsLayoutProps = {
  children: ReactNode;
};

export default function ToolsLayout({ children }: ToolsLayoutProps) {
  const ui = loadUi(DEFAULT_LOCALE);
  return (
    <SiteLayout locale={DEFAULT_LOCALE} market={null} ui={ui}>
      {children}
    </SiteLayout>
  );
}