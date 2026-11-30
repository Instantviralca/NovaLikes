import type { ReactNode } from 'react';

import { SiteJsonLd } from '@/components/seo/site-json-ld';

type MarketingLayoutProps = {
  children: ReactNode;
};

export default function MarketingLayout({ children }: MarketingLayoutProps) {
  return (
    <>
      <SiteJsonLd />
      {children}
    </>
  );
}
