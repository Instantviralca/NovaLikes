'use client';

import Link from 'next/link';

import { useI18nChrome } from '@/components/i18n/i18n-chrome';
import { useAccountNav } from '@/components/navigation/use-account-nav';
import { prefetchForHref } from '@/lib/linking/prefetch';

type FooterLoginLinkProps = {
  href: string;
};

export function FooterLoginLink({ href }: FooterLoginLinkProps) {
  const { ui } = useI18nChrome();
  const accountNav = useAccountNav(ui.nav.logIn);
  if (accountNav.href !== '/login') return null;
  return (
    <li>
      <Link href={href} prefetch={prefetchForHref(href)}>
        {ui.nav.logIn}
      </Link>
    </li>
  );
}