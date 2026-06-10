import { createFileRoute } from '@tanstack/react-router';
import { AlertCircle, Clock, CreditCard, FileText, Mail, Scale, Shield, UserCheck } from 'lucide-react';

import { m } from '@/paraglide/messages.js';

export const Route = createFileRoute('/(public)/terms-of-service')({
  params: {
    parse: (params: { locale?: string }) => {
      const { locale } = params;
      if (locale && !['en', 'ar'].includes(locale)) {
        return { locale: 'en' as const };
      }
      return { locale: locale as 'en' | 'ar' | undefined };
    },
    stringify: ({ locale }: { locale?: 'en' | 'ar' | undefined }) => ({
      locale: locale || ''
    })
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

      meta: [{ title: m.terms_title() }, { name: 'description', content: m.terms_description() }],
      links: [
        { rel: 'canonical', href: 'https://yourdomain.com/terms' },
        {
          rel: 'alternate',
          hreflang: 'en',
          href: 'https://yourdomain.com/terms'
        },
        {
          rel: 'alternate',
          hreflang: 'ar',
          href: 'https://yourdomain.com/ar/terms'
        }
      ]
    };
  },
  component: TermsOfServicePage
});

function TermsOfServicePage() {
  const { isRTL } = Route.useRouteContext();
  const effectiveDate = m.terms_effective_date();

  const termsSections = [
    {
      icon: FileText,
      title: m.terms_acceptance_title(),
      content: m.terms_acceptance_content()
    },
    {
      icon: UserCheck,
      title: m.terms_eligibility_title(),
      content: m.terms_eligibility_content()
    },
    {
      icon: Clock,
      title: m.terms_appointments_title(),
      content: [
        m.terms_appointments_point_1(),
        m.terms_appointments_point_2(),
        m.terms_appointments_point_3(),
        m.terms_appointments_point_4(),
        m.terms_appointments_point_5()
      ]
    },
    {
      icon: CreditCard,
      title: m.terms_billing_title(),
      content: [
        m.terms_billing_point_1(),
        m.terms_billing_point_2(),
        m.terms_billing_point_3(),
        m.terms_billing_point_4(),
        m.terms_billing_point_5()
      ]
    },
    {
      icon: Scale,
      title: m.terms_telehealth_title(),
      content: [
        m.terms_telehealth_point_1(),
        m.terms_telehealth_point_2(),
        m.terms_telehealth_point_3(),
        m.terms_telehealth_point_4(),
        m.terms_telehealth_point_5()
      ]
    },
    {
      icon: AlertCircle,
      title: m.terms_emergencies_title(),
      content: m.terms_emergencies_content()
    }
  ];

  return (
    <div className={`min-h-screen bg-gray-50 py-12 ${isRTL ? 'rtl' : 'ltr'}`}>
      <div className={`container mx-auto max-w-4xl px-4 ${isRTL ? 'text-right' : ''}`}>
        {/* Header */}
        <div className='mb-8 text-center'>
          <div className='mb-4 inline-flex rounded-full bg-teal-100 p-3'>
            <FileText className='h-8 w-8 text-teal-600' />
          </div>
          <h1 className='mb-2 font-bold text-3xl text-gray-900'>{m.terms_title()}</h1>
          <p className='text-gray-600'>{m.terms_subtitle()}</p>
          <p className='mt-2 text-gray-500 text-sm'>
            {m.terms_effective_label()} {effectiveDate}
          </p>
        </div>

        {/* Introduction */}
        <div className='mb-8 rounded-lg border border-yellow-200 bg-yellow-50 p-6'>
          <div className={`flex items-start gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
            <Shield className='mt-0.5 h-5 w-5 shrink-0 text-yellow-700' />
            <div>
              <h2 className='mb-2 font-semibold text-lg text-yellow-900'>{m.terms_legal_notice_title()}</h2>
              <p className='text-yellow-800'>{m.terms_legal_notice_content()}</p>
            </div>
          </div>
        </div>

        {/* Terms Sections */}
        <div className='space-y-6'>
          {termsSections.map((section, index) => (
            <div
              className='rounded-lg border bg-white p-6 shadow-sm'
              key={index}
            >
              <div className={`mb-3 flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <div className='rounded-lg bg-teal-100 p-2'>
                  <section.icon className='h-5 w-5 text-teal-600' />
                </div>
                <h2 className='font-semibold text-gray-900 text-xl'>{section.title}</h2>
              </div>
              {Array.isArray(section.content) ? (
                <ul className={`space-y-2 ${isRTL ? 'mr-4' : 'ml-4'}`}>
                  {section.content.map((item, itemIndex) => (
                    <li
                      className={`flex items-start gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}
                      key={itemIndex}
                    >
                      <span className='mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500' />
                      <span className='text-gray-700'>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className='text-gray-700'>{section.content}</p>
              )}
            </div>
          ))}
        </div>

        {/* Liability Section */}
        <div className='mt-8 rounded-lg border border-red-200 bg-red-50 p-6'>
          <h2 className='mb-3 font-semibold text-lg text-red-900'>{m.terms_liability_title()}</h2>
          <p className='text-red-800'>{m.terms_liability_content()}</p>
        </div>

        {/* Contact Section */}
        <div className='mt-8 rounded-lg border border-teal-200 bg-teal-50 p-6'>
          <div className='flex flex-col items-center text-center'>
            <Mail className='mb-3 h-8 w-8 text-teal-600' />
            <h2 className='mb-2 font-semibold text-teal-900 text-xl'>{m.terms_contact_title()}</h2>
            <p className='mb-4 text-teal-800'>{m.terms_contact_description()}</p>
            <a
              className='text-teal-700 hover:underline'
              href='mailto:legal@smartclinic.com'
            >
              legal@smartclinic.com
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
