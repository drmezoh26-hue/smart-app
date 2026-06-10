import type { Locale } from '@/paraglide/runtime';

import type { FileRoutesByTo } from '../routeTree.gen';

type RoutePath = keyof FileRoutesByTo;

const excludedPaths = ['admin', 'record', 'api', 'patient', 'doctor', 'protected'] as const;

type PublicRoutePath = Exclude<
  RoutePath,
  | `${string}${(typeof excludedPaths)[number]}${string}`
  | `${string}${(typeof excludedPaths)[number]}`
  | `${string}/${(typeof excludedPaths)[number]}/${string}`
>;

type TranslatedPathname = {
  pattern: string;
  localized: Array<[Locale, string]>;
};

function toUrlPattern(path: string) {
  return (
    path
      // catch-all
      .replace(/\/\$$/, '/:path(.*)?')
      // optional parameters: {-$param}
      .replace(/\{-\$([a-zA-Z0-9_]+)\}/g, ':$1?')
      // named parameters: $param
      .replace(/\$([a-zA-Z0-9_]+)/g, ':$1')
      // remove trailing slash
      .replace(/\/+$/, '')
  );
}

function createTranslatedPathnames(input: Record<PublicRoutePath, Record<Locale, string>>): TranslatedPathname[] {
  return Object.entries(input).map(([pattern, locales]) => ({
    pattern: toUrlPattern(pattern),
    localized: Object.entries(locales).map(
      ([locale, path]) => [locale as Locale, `/${locale}${toUrlPattern(path)}`] satisfies [Locale, string]
    )
  }));
}

export const translatedPathnames = createTranslatedPathnames({
  '/': {
    en: '/',
    ar: '/'
  },
  '/about': {
    en: '/about',
    ar: '/ar/about'
  },
  '/services': {
    en: '/services',
    ar: '/ar/services'
  },
  '/privacy-policy': {
    en: '/privacy-policy',
    ar: '/ar/privacy-policy'
  },
  '/terms-of-service': {
    en: '/terms-of-service',
    ar: '/ar/terms-of-service'
  },
  '/sign-in': {
    en: '/sign-in',
    ar: '/ar/sign-in'
  },
  '/sign-up': {
    en: '/sign-up',
    ar: '/ar/sign-up'
  },
  '/forgot-password': {
    en: '/forgot-password',
    ar: '/ar/forgot-password'
  },
  '/support': {
    en: '/support',
    ar: '/ar/support'
  },
  '/profile': {
    en: '/profile',
    ar: '/ar/profile'
  }
});
