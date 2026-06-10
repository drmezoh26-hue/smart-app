import { createFileRoute, Link } from '@tanstack/react-router';
import { Baby, Calendar, Heart, Shield, Stethoscope, Users } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { m } from '@/paraglide/messages.js';

export const Route = createFileRoute('/(public)/about')({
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
      meta: [{ title: m.about_title() }, { name: 'description', content: m.about_description() }],
      links: [
        { rel: 'canonical', href: 'https://yourdomain.com/about' },
        {
          rel: 'alternate',
          hreflang: 'en',
          href: 'https://yourdomain.com/about'
        },
        {
          rel: 'alternate',
          hreflang: 'ar',
          href: 'https://yourdomain.com/ar/about'
        }
      ]
    };
  },
  component: About
});

function About() {
  const { isRTL, locale } = Route.useRouteContext();

  const stats = [
    {
      icon: Users,
      value: m.stats_happy_children(),
      label: m.stats_happy_children_label(),
      color: 'text-blue-600'
    },
    {
      icon: Stethoscope,
      value: m.stats_expert_pediatricians(),
      label: m.stats_expert_pediatricians_label(),
      color: 'text-teal-600'
    },
    {
      icon: Calendar,
      value: m.stats_appointments(),
      label: m.stats_appointments_label(),
      color: 'text-purple-600'
    },
    {
      icon: Heart,
      value: m.stats_satisfaction(),
      label: m.stats_satisfaction_label(),
      color: 'text-pink-600'
    }
  ];

  const values = [
    {
      title: m.value_compassionate_title(),
      description: m.value_compassionate_description(),
      icon: Heart
    },
    {
      title: m.value_expert_title(),
      description: m.value_expert_description(),
      icon: Users
    },
    {
      title: m.value_technology_title(),
      description: m.value_technology_description(),
      icon: Shield
    },
    {
      title: m.value_family_title(),
      description: m.value_family_description(),
      icon: Baby
    }
  ];

  const getLocalizedPath = (path: string) => {
    if (locale === 'en') return path;
    return `/${locale}${path}`;
  };

  return (
    <main className={`min-h-screen ${isRTL ? 'rtl' : 'ltr'}`}>
      {/* Hero Section */}
      <section className='relative overflow-hidden bg-linear-to-br from-blue-50 via-teal-50 to-green-50 py-20'>
        <div className='absolute inset-0 overflow-hidden'>
          <div className='absolute -top-40 -right-40 h-96 w-96 rounded-full bg-linear-to-br from-blue-200/30 to-teal-200/30 blur-3xl' />
          <div className='absolute -bottom-40 -left-40 h-96 w-96 rounded-full bg-linear-to-br from-purple-200/30 to-pink-200/30 blur-3xl' />
        </div>

        <div className='relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
          <div className='text-center'>
            <div className='mb-6 inline-flex items-center gap-2 rounded-full bg-green-100 px-4 py-2'>
              <Heart className='h-4 w-4 text-green-600' />
              <span className='font-medium text-green-700 text-sm'>{m.hero_badge()}</span>
            </div>

            <h1 className='mb-6 bg-linear-to-r from-blue-600 via-teal-600 to-green-600 bg-clip-text font-bold text-5xl text-transparent tracking-tight sm:text-6xl'>
              {m.hero_title()}
            </h1>

            <p className='mx-auto mb-8 max-w-2xl text-gray-600 text-lg'>{m.hero_description()}</p>

            <div className={`flex flex-wrap justify-center gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
              <Button
                asChild
                variant='default'
              >
                <Link
                  className='inline-flex items-center gap-2'
                  to={getLocalizedPath('/dashboard')}
                >
                  <Stethoscope className={`h-5 w-5 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                  {m.hero_meet_team()}
                </Link>
              </Button>
              <Button
                asChild
                variant='outline'
              >
                <Link
                  className='inline-flex items-center gap-2'
                  to={getLocalizedPath('/dashboard/appointments')}
                >
                  <Calendar className={`h-5 w-5 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                  {m.hero_schedule_visit()}
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className='border-gray-100 border-b bg-white py-16'>
        <div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
          <div className='grid grid-cols-2 gap-8 md:grid-cols-4'>
            {stats.map((stat, index) => (
              <div
                className='text-center'
                key={index}
              >
                <div className='mb-3 flex justify-center'>
                  <div className='rounded-full bg-gray-100 p-3'>
                    <stat.icon className={`h-6 w-6 ${stat.color}`} />
                  </div>
                </div>
                <p className='font-bold text-2xl text-gray-900'>{stat.value}</p>
                <p className='text-gray-600 text-sm'>{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Our Story Section */}
      <section className='py-16'>
        <div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
          <div className={`grid gap-12 lg:grid-cols-2 lg:gap-16 ${isRTL ? 'lg:flex-row-reverse' : ''}`}>
            <div>
              <p className='island-kicker mb-2 font-semibold text-sm text-teal-600 uppercase tracking-wide'>
                {m.story_kicker()}
              </p>
              <h2 className='mb-4 font-bold text-3xl text-gray-900 sm:text-4xl'>{m.story_title()}</h2>
              <div className='space-y-4 text-gray-600'>
                <p>{m.story_paragraph_1()}</p>
                <p>{m.story_paragraph_2()}</p>
                <p>{m.story_paragraph_3()}</p>
              </div>
            </div>

            <div className='relative'>
              <div className='absolute inset-0 bg-linear-to-br from-blue-400 to-teal-400 opacity-20 blur-2xl' />
              <div className='relative rounded-2xl border border-gray-200 bg-linear-to-br from-white to-gray-50 p-8 shadow-lg'>
                <div className='mb-6 text-teal-600'>
                  <Heart className='h-12 w-12' />
                </div>
                <h3 className='mb-4 font-semibold text-2xl text-gray-900'>{m.mission_title()}</h3>
                <p className='mb-6 text-gray-600'>{m.mission_description()}</p>
                <div className='border-gray-200 border-t pt-6'>
                  <h4 className='mb-2 font-semibold text-gray-900'>{m.vision_title()}</h4>
                  <p className='text-gray-600'>{m.vision_description()}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Values Section */}
      <section className='bg-gray-50 py-16'>
        <div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
          <div className='mb-12 text-center'>
            <h2 className='mb-4 font-bold text-3xl text-gray-900'>{m.values_title()}</h2>
            <p className='mx-auto max-w-2xl text-gray-600'>{m.values_subtitle()}</p>
          </div>

          <div className='grid gap-6 sm:grid-cols-2 lg:grid-cols-4'>
            {values.map((value, index) => (
              <Card
                className='group transition-all hover:shadow-lg'
                key={index}
              >
                <CardHeader>
                  <div className='mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-teal-100 text-teal-600 transition-transform group-hover:scale-110'>
                    <value.icon className='h-6 w-6' />
                  </div>
                  <CardTitle className='text-gray-900'>{value.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className='text-gray-600'>{value.description}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className='py-16'>
        <div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
          <div className='relative overflow-hidden rounded-2xl bg-linear-to-r from-blue-600 to-teal-600 p-8 text-center text-white shadow-xl md:p-12'>
            <div className='absolute inset-0 opacity-10'>
              <div className='absolute -top-24 -right-24 h-64 w-64 rounded-full bg-white' />
              <div className='absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-white' />
            </div>

            <div className='relative'>
              <h2 className='mb-4 font-bold text-3xl'>{m.cta_title()}</h2>
              <p className='mx-auto mb-8 max-w-2xl text-blue-100'>{m.cta_description()}</p>
              <div className={`flex flex-wrap justify-center gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <Button
                  asChild
                  className='bg-white text-teal-600 hover:bg-gray-100'
                >
                  <Link to={getLocalizedPath('/dashboard/appointments')}>
                    <Calendar className={`h-5 w-5 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                    {m.book_appointment()}
                  </Link>
                </Button>
                <Button
                  asChild
                  className='border-2 border-white/30 bg-transparent text-white hover:bg-white/10'
                  variant='outline'
                >
                  <Link to={getLocalizedPath('/dashboard')}>
                    <Users className={`h-5 w-5 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                    {m.cta_meet_team()}
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
