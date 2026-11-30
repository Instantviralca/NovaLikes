'use client';

import { AccountNavLink } from '@/components/navigation/account-nav-link';
import { useAccountNav } from '@/components/navigation/use-account-nav';
import { useI18nChrome } from '@/components/i18n/i18n-chrome';

type AccountNavSlotProps = {
  className?: string;
};

export function AccountNavSlot({ className }: AccountNavSlotProps) {
  const { ui } = useI18nChrome();
  const accountNav = useAccountNav(ui.nav.logIn);
  return <AccountNavLink accountNav={accountNav} className={className} />;
}