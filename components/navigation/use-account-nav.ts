'use client';

import { useEffect, useState } from 'react';

import { ACCOUNT_NAV } from '@/lib/customers/messages';
export type ClientAccountNavState = {
  href: string;
  label: string;
};

export function useAccountNav(loginLabel: string): ClientAccountNavState {
  const [nav, setNav] = useState<ClientAccountNavState>({
    href: '/login',
    label: loginLabel,
  });

  useEffect(() => {
    let cancelled = false;
    void fetch('/api/account/me', { credentials: 'same-origin' })
      .then((res) => {
        if (cancelled) return;
        if (res.ok) {
          setNav({ href: '/dashboard', label: ACCOUNT_NAV.dashboard });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [loginLabel]);

  return nav;
}