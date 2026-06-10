import * as Sentry from '@sentry/tanstackstart-react';

const sentryDsn = import.meta.env?.VITE_SENTRY_DSN ?? process.env.VITE_SENTRY_DSN;

if (!sentryDsn) {
  console.warn('VITE_SENTRY_DSN is not defined. Sentry is not running.');
} else {
  Sentry.init({
    dsn: 'https://12ac9bd1cc7d2b1fc1dd6284984d591e@o4511516370403328.ingest.de.sentry.io/4511516381872208',
    // Adds request headers and IP for users, for more info visit:
    // https://docs.sentry.io/platforms/javascript/guides/tanstackstart-react/configuration/options/#sendDefaultPii
    sendDefaultPii: true,
    tracesSampleRate: 1.0,
    replaysSessionSampleRate: 1.0,
    replaysOnErrorSampleRate: 1.0
  });
}
