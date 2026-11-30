import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Alexandria, Geist } from 'next/font/google';

import { AnalyticsProvider } from '@/components/analytics';
import { LazyCartDrawer } from '@/components/commerce/cart/lazy-cart-drawer';
import { CartToastProvider } from '@/components/feedback/cart-toast';
import { I18nChromeProvider } from '@/components/i18n/i18n-chrome';
import { CartProvider } from '@/lib/cart';
import { CartUiProvider } from '@/lib/cart/cart-ui-context';
import { loadUi } from '@/lib/i18n/content/load';
import { HTML_LANG, LOCALE_DIR } from '@/lib/i18n/config';
import { getRequestLocale } from '@/lib/i18n/request-locale';
import { getRequestMarket } from '@/lib/market/request-market';
import { cn } from '@/lib/utils';
import { seoSiteConfig } from '@/config/seo';
import { titles } from '@/seo/titles';
import '@/styles/globals.css';

/**
 * Same Geist typeface as `geist/font/sans`, loaded via next/font (display: swap).
 * Variable file covers above-the-fold weights; single latin preload.
 */
const geistSans = Geist({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-geist-sans',
  preload: true,
  adjustFontFallback: true,
});

const alexandria = Alexandria({
  subsets: ['arabic', 'latin'],
  variable: '--font-alexandria',
  display: 'swap',
});

/**
 * Root metadata — Document 14.07.
 * metadataBase set once; page-level generateMetadata/metadata owns titles.
 */
export const metadata: Metadata = {
  metadataBase: new URL(seoSiteConfig.productionDomain),
  title: {
    default: titles.home(),
    template: seoSiteConfig.defaultTitleTemplate,
  },
  description: seoSiteConfig.defaultDescription,
};

type RootLayoutProps = {
  children: ReactNode;
};

/** Root layout — public chrome lives in route-group layouts so /admin stays clean. */
/** Document lang/dir follow the public URL via middleware headers (not session cookies). */
export default async function RootLayout({ children }: RootLayoutProps) {
  const [locale, market] = await Promise.all([getRequestLocale(), getRequestMarket()]);
  const ui = loadUi(locale);
  const isArabic = locale === 'ar';
  return (
    <html
      lang={HTML_LANG[locale]}
      dir={LOCALE_DIR[locale]}
      className={cn(geistSans.variable, isArabic && alexandria.variable)}
    >
      <body
        className={cn(
          isArabic ? alexandria.className : geistSans.className,
          'antialiased',
        )}
      >
        <I18nChromeProvider locale={locale} market={market} ui={ui}>
          <AnalyticsProvider>
            <CartProvider>
              <CartUiProvider>
                <CartToastProvider>
                  {children}
                  <LazyCartDrawer />
                </CartToastProvider>
              </CartUiProvider>
            </CartProvider>
          </AnalyticsProvider>
        </I18nChromeProvider>
      </body>
    </html>
  );
}
