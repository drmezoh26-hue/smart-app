import * as Sentry from '@sentry/tanstackstart-react';
import { createRouter as createTanStackRouter } from '@tanstack/react-router';
import { setupRouterSsrQueryIntegration } from '@tanstack/react-router-ssr-query';

import { getContext } from './integrations/tanstack-query/root-provider';
import { routeTree } from './routeTree.gen';

// Initialize Sentry on client side
if (typeof window !== 'undefined') {
  Sentry.init({
    dsn: 'https://12ac9bd1cc7d2b1fc1dd6284984d591e@o4511516370403328.ingest.de.sentry.io/4511516381872208',
    environment: import.meta.env.MODE,
    tracesSampleRate: 1.0,
    dataCollection: { userInfo: false }
  });
}

export function getRouter() {
  const context = getContext();

  const router = createTanStackRouter({
    routeTree,
    context,
    scrollRestoration: true,
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0
  });

  setupRouterSsrQueryIntegration({ router, queryClient: context.queryClient });

  return router;
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
