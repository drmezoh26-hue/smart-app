import { createFileRoute } from '@tanstack/react-router';

import { m } from '@/paraglide/messages.js';

export const Route = createFileRoute('/(public)/privacy-policy')({
  params: {
    parse: (params: { locale?: string }) => {
      const { locale } = params;
      if (locale && !['en', 'ar'].includes(locale)) {
        return { locale: 'en' as const };
      }
      return { locale: locale as 'en' | 'ar' | undefined };
    },
    stringify: ({ locale }) => ({ locale: locale || '' })
  },
  beforeLoad: async ({ params }) => {
    const locale = params.locale || 'en';
    const dir = locale === 'ar' ? 'rtl' : 'ltr';
    return { locale, dir, isRTL: locale === 'ar' };
  },
  head: ({ params }) => {
    const locale = params.locale || 'en';
    const dir = locale === 'ar' ? 'rtl' : 'ltr';
    return {
      htmlAttrs: {
        dir,
        lang: locale
      },
      meta: [{ title: m.privacy_title() }, { name: 'description', content: m.privacy_description() }],
      links: [
        { rel: 'canonical', href: 'https://yourdomain.com/privacy-policy' },
        {
          rel: 'alternate',
          hreflang: 'en',
          href: 'https://yourdomain.com/privacy-policy'
        },
        {
          rel: 'alternate',
          hreflang: 'ar',
          href: 'https://yourdomain.com/ar/privacy-policy'
        }
      ]
    };
  },
  component: PrivacyPolicyPage
});

function PrivacyPolicyPage() {
  const { isRTL } = Route.useRouteContext();

  return (
    <div className={`min-h-screen px-4 py-12 sm:px-6 lg:px-8 ${isRTL ? 'rtl' : 'ltr'}`}>
      <div className={`mx-auto max-w-3xl space-y-8 ${isRTL ? 'text-right' : ''}`}>
        <h1 className='font-bold text-3xl text-foreground'>{m.privacy_title()}</h1>

        <section>
          <h2 className='mb-3 font-semibold text-foreground text-xl'>{m.privacy_introduction_title()}</h2>
          <p className='text-base text-muted-foreground leading-relaxed'>{m.privacy_introduction_content()}</p>
        </section>

        <section>
          <h2 className='mb-3 font-semibold text-foreground text-xl'>{m.privacy_data_collection_title()}</h2>
          <p className='text-base text-muted-foreground leading-relaxed'>{m.privacy_data_collection_content()}</p>
        </section>

        <section>
          <h2 className='mb-3 font-semibold text-foreground text-xl'>{m.privacy_no_misuse_title()}</h2>
          <p className='text-base text-muted-foreground leading-relaxed'>{m.privacy_no_misuse_content()}</p>
        </section>

        <section>
          <h2 className='mb-3 font-semibold text-foreground text-xl'>{m.privacy_demo_title()}</h2>
          <p className='text-base text-muted-foreground leading-relaxed'>{m.privacy_demo_content()}</p>
        </section>

        <section>
          <h2 className='mb-3 font-semibold text-foreground text-xl'>{m.privacy_contact_title()}</h2>
          <p className='text-base text-muted-foreground leading-relaxed'>
            {m.privacy_contact_content_before_link()}{' '}
            <a
              className='font-medium text-primary hover:underline'
              href='mailto:contact@kiranism.dev'
            >
              contact@kiranism.dev
            </a>
            {m.privacy_contact_content_after_link()}
          </p>
        </section>

        <div className='border-border border-t pt-4'>
          <p className='text-muted-foreground text-sm'>
            {m.privacy_last_updated()} {m.privacy_last_updated_date()}
          </p>
        </div>
      </div>
    </div>
  );
}
