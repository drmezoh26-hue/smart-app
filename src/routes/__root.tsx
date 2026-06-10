import * as Sentry from '@sentry/tanstackstart-react';
import { TanStackDevtools } from '@tanstack/react-devtools';
import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext, HeadContent, Link, Scripts } from '@tanstack/react-router';
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools';
import { ThemeProvider } from 'next-themes';
import React, { useEffect } from 'react';
import { Toaster } from 'sonner';

import Footer from '#/components/Footer';
import Header from '#/components/Header';
import { HotkeysProvider } from '#/components/hotkeys';
import { InfobarProvider } from '#/components/infobar';
import { TooltipProvider } from '#/components/ui/tooltip';
import PowerSyncProvider from '#/integrations/powersync/provider';
import TanStackQueryDevtools from '#/integrations/tanstack-query/devtools';
import { ActiveThemeProvider } from '@/components/themes/active-theme';
import { m } from '@/paraglide/messages';
import { getLocale, locales, setLocale } from '@/paraglide/runtime';

import appCss from '../styles.css?url';

// Fix: Import or define missing components
// If clinicStoreDevtool is not defined, comment it out or define it
// const clinicStoreDevtool = { name: "Clinic Store", render: null };

interface MyRouterContext {
  queryClient: QueryClient;
}

// Custom error boundary component with Sentry integration
class MyErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Send error to Sentry
    Sentry.captureException(error, {
      extra: {
        componentStack: errorInfo.componentStack,
        ...errorInfo
      }
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className='flex min-h-screen items-center justify-center bg-red-50 p-4'>
          <div className='max-w-md text-center'>
            <h1 className='mb-4 font-bold text-2xl text-red-600'>Something went wrong</h1>
            <pre className='overflow-auto rounded bg-red-100 p-4 text-red-500 text-sm'>
              {(this.state.error as Error)?.message || 'An unexpected error occurred'}
            </pre>
            <button
              className='mt-4 rounded bg-red-600 px-4 py-2 text-white transition-colors hover:bg-red-700'
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              type='button'
            >
              Try again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Wrap error boundary with Sentry's HOC
const SentryWrappedErrorBoundary = Sentry.withErrorBoundary(MyErrorBoundary, {
  fallback: ({ error, componentStack, eventId }) => (
    <div className='flex min-h-screen items-center justify-center bg-red-50 p-4'>
      <div className='max-w-md text-center'>
        <h1 className='mb-4 font-bold text-2xl text-red-600'>Application Error</h1>
        <p className='mb-4 text-gray-600'>We've been notified about this issue.</p>
        <details className='overflow-auto rounded bg-red-100 p-4 text-left text-sm'>
          <summary className='mb-2 cursor-pointer font-semibold'>Error Details</summary>
          <pre className='whitespace-pre-wrap text-red-500'>{(error as Error)?.message || 'Unknown error'}</pre>
          {componentStack && <pre className='mt-2 whitespace-pre-wrap text-gray-600 text-xs'>{componentStack}</pre>}
          {eventId && <p className='mt-2 text-gray-500 text-xs'>Error ID: {eventId}</p>}
        </details>
        <button
          className='mt-4 rounded bg-red-600 px-4 py-2 text-white transition-colors hover:bg-red-700'
          onClick={() => window.location.reload()}
          type='button'
        >
          Reload Page
        </button>
      </div>
    </div>
  ),
  showDialog: false,
  beforeCapture: (scope, componentStack) => {
    scope.setTag('component', 'root-error-boundary');
    scope.setExtra('componentStack', componentStack);
  }
});

const activeTheme = 'system';

export const Route = createRootRouteWithContext<MyRouterContext>()({
  beforeLoad: async () => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('lang', getLocale());
    }
  },

  head: () => ({
    meta: [
      {
        charSet: 'utf-8'
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1'
      },
      {
        title: 'Smart App - Healthcare Management System'
      }
    ],
    links: [
      {
        rel: 'stylesheet',
        href: appCss
      }
    ]
  }),

  errorComponent: ({ error }) => {
    useEffect(() => {
      Sentry.captureException(error, {
        tags: {
          location: 'route-error-component'
        }
      });
    }, [error]);

    return (
      <div className='flex min-h-screen items-center justify-center bg-orange-50 p-4'>
        <div className='max-w-md text-center'>
          <h1 className='mb-4 font-bold text-2xl text-orange-600'>Route Error</h1>
          <p className='mb-4 text-gray-600'>Something went wrong while loading this page.</p>
          <pre className='overflow-auto rounded bg-orange-100 p-4 text-orange-500 text-sm'>
            {error?.message || 'An error occurred loading this route'}
          </pre>
          <button
            className='mt-4 rounded bg-orange-600 px-4 py-2 text-white transition-colors hover:bg-orange-700'
            onClick={() => window.location.reload()}
            type='button'
          >
            Reload Page
          </button>
        </div>
      </div>
    );
  },

  // Fix: Wrap children in a fragment with proper provider nesting
  shellComponent: ({ children }: { children: React.ReactNode }) => {
    return (
      <html
        lang={getLocale()}
        suppressHydrationWarning
      >
        <head>
          <HeadContent />
        </head>
        <body>
          <div className='flex justify-between gap-2 p-2 text-lg'>
            <div className='flex gap-2 text-lg'>
              <Link
                activeOptions={{ exact: true }}
                activeProps={{
                  className: 'font-bold'
                }}
                search={{ locale: getLocale() }}
                to='/'
              >
                {m.home_page()}
              </Link>

              <Link
                activeProps={{
                  className: 'font-bold'
                }}
                params={{ locale: getLocale() as 'en' | 'ar' }}
                to='/about'
              >
                {m.about_page()}
              </Link>
            </div>

            <div className='flex gap-2 text-lg'>
              {locales.map(locale => (
                <button
                  className='cursor-pointer rounded border border-gray-300 p-1 px-2 [&[data-active-locale=true]]:bg-gray-500 [&[data-active-locale=true]]:text-white'
                  data-active-locale={locale === getLocale()}
                  key={locale}
                  onClick={() => setLocale(locale)}
                  type='button'
                >
                  {locale}
                </button>
              ))}
            </div>
          </div>

          <hr />

          <div className='p-2'>{children}</div>
          <TooltipProvider>
            <ThemeProvider
              attribute='class'
              defaultTheme='system'
              disableTransitionOnChange
              enableColorScheme
              enableSystem
            >
              <ActiveThemeProvider initialTheme={activeTheme}>
                <HotkeysProvider>
                  {/* Main application content */}
                  <SentryWrappedErrorBoundary>
                    <PowerSyncProvider>
                      <InfobarProvider defaultOpen={false}>
                        <Header />
                        <main className='min-h-screen'>{children}</main>
                        <Footer />
                        <Toaster />
                      </InfobarProvider>
                    </PowerSyncProvider>
                  </SentryWrappedErrorBoundary>

                  {/* Devtools - only in development */}
                  {import.meta.env.DEV && (
                    <TanStackDevtools
                      config={{
                        position: 'bottom-right'
                      }}
                      plugins={[
                        {
                          name: 'Tanstack Router',
                          render: <TanStackRouterDevtoolsPanel />
                        },
                        // Comment out missing plugins
                        // clinicStoreDevtool,
                        TanStackQueryDevtools
                      ].filter(Boolean)}
                    />
                  )}
                </HotkeysProvider>
              </ActiveThemeProvider>
            </ThemeProvider>
          </TooltipProvider>
          <Scripts />
        </body>
      </html>
    );
  }
});
