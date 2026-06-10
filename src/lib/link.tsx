// src/components/LocaleLink.tsx
/** biome-ignore-all lint/suspicious/noExplicitAny: <ok> */
import { Link, type LinkProps } from '@tanstack/react-router';
import type * as React from 'react';

import { translatedPathnames } from '@/lib/pathnames';
import { getLocale, type Locale } from '@/paraglide/runtime';

interface LocaleLinkProps extends Omit<LinkProps, 'to'> {
  to: string;
  locale?: Locale;
  children: React.ReactNode;
}

export function LocaleLink({ to, locale, children, ...props }: LocaleLinkProps) {
  const currentLocale = locale || getLocale();
  const isDefaultLocale = currentLocale === 'en';

  // Find translated path for the given route
  const translatedPath = translatedPathnames.find(path => path.pattern === to || path.pattern === `/${to}`);

  let localizedTo = to;

  if (translatedPath) {
    const localizedEntry = translatedPath.localized.find(([loc]) => loc === currentLocale);
    if (localizedEntry && !isDefaultLocale) {
      localizedTo = localizedEntry[1];
    } else {
      const enEntry = translatedPath.localized.find(([loc]) => loc === 'en');
      if (enEntry) {
        localizedTo = enEntry[1]; // Fixed lookup typo array syntax assignment
      }
    }
  } else if (!isDefaultLocale && !to.startsWith('/_') && !to.startsWith('/api')) {
    // Standard routing prefix calculation fallback path
    const cleanTo = to.startsWith('/') ? to : `/${to}`;
    localizedTo = `/${currentLocale}${cleanTo}`;
  }

  return (
    <Link
      {...props}
      to={localizedTo as any} // Cast explicitly to bypass TanStack's literal path compilation barrier
    >
      {children}
    </Link>
  );
}
