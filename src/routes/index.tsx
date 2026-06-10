// routes/index.tsx

import { createFileRoute, Link, redirect } from '@tanstack/react-router';
import {
  Activity,
  ArrowRight,
  Award,
  Baby,
  Calendar,
  CheckCircle,
  ChevronRight,
  Clock,
  Heart,
  Mail,
  MapPin,
  Phone,
  Quote,
  Shield,
  Star,
  Stethoscope,
  Syringe,
  Users
} from 'lucide-react';

import LocaleSwitcher from '@/components/LocaleSwitcher';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { getSession } from '@/lib/auth/functions';
import { m } from '@/paraglide/messages';
import { getUserRole } from '@/server/auth';

import { Icons } from '../components/icons';

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>) => {
    return {
      locale: (search.locale as string) || 'en'
    };
  },
  beforeLoad: async ({ search }) => {
    const locale = search.locale || 'en';
    const session = await getSession();

    if (session?.user) {
      const role = await getUserRole();
      if (role && role !== 'PATIENT') {
        // Redirect to role-specific dashboard
        throw redirect({
          to: role.toLowerCase() === 'admin' ? '/admin' : '/doctor'
        });
      }
      // Patients go to patient dashboard
      if (role === 'PATIENT') {
        throw redirect({
          to: '/patient'
        });
      }
    }

    const dir = locale === 'ar' ? 'rtl' : 'ltr';
    return { locale, dir, isRTL: locale === 'ar', session };
  },
  head: ({ loaderData }) => {
    const locale = (loaderData as unknown as { locale?: string })?.locale || 'en';
    const dir = locale === 'ar' ? 'rtl' : 'ltr';

    return {
      htmlAttrs: {
        dir,
        lang: locale
      },
      meta: [
        {
          title: `${m.clinic_name()} | ${m.hero_title()}`
        },
        {
          name: 'description',
          content: m.hero_description()
        },
        {
          name: 'keywords',
          content: "pediatric clinic, neonatal care, child health, vaccinations, pediatrician, children's hospital"
        },
        {
          property: 'og:title',
          content: `${m.clinic_name()} — ${m.hero_title()}`
        },
        {
          property: 'og:description',
          content: m.hero_description()
        },
        { property: 'og:type', content: 'website' },
        { name: 'twitter:card', content: 'summary_large_image' }
      ],
      links: [
        { rel: 'canonical', href: 'https://smartclinic.com' },
        { rel: 'alternate', hreflang: 'en', href: 'https://smartclinic.com' },
        {
          rel: 'alternate',
          hreflang: 'ar',
          href: 'https://smartclinic.com/ar'
        }
      ]
    };
  },
  component: HomePage
});

function HomePage() {
  const { isRTL, locale, session } = Route.useRouteContext();

  const features = [
    {
      icon: Baby,
      title: m.feature_pediatric_excellence_title(),
      description: m.feature_pediatric_excellence_desc(),
      color: 'text-blue-600',
      bgColor: 'bg-blue-100'
    },
    {
      icon: Syringe,
      title: m.feature_immunization_title(),
      description: m.feature_immunization_desc(),
      color: 'text-green-600',
      bgColor: 'bg-green-100'
    },
    {
      icon: Activity,
      title: m.feature_growth_tracking_title(),
      description: m.feature_growth_tracking_desc(),
      color: 'text-purple-600',
      bgColor: 'bg-purple-100'
    },
    {
      icon: Heart,
      title: m.feature_compassionate_care_title(),
      description: m.feature_compassionate_care_desc(),
      color: 'text-pink-600',
      bgColor: 'bg-pink-100'
    }
  ];

  const services = [
    {
      name: m.service_well_child(),
      description: m.service_well_child_desc(),
      icon: Stethoscope
    },
    {
      name: m.service_vaccinations(),
      description: m.service_vaccinations_desc(),
      icon: Syringe
    },
    {
      name: m.service_sick_child(),
      description: m.service_sick_child_desc(),
      icon: Heart
    },
    {
      name: m.service_developmental(),
      description: m.service_developmental_desc(),
      icon: Activity
    },
    {
      name: m.service_nutrition(),
      description: m.service_nutrition_desc(),
      icon: Baby
    },
    {
      name: m.service_emergency(),
      description: m.service_emergency_desc(),
      icon: Shield
    }
  ];

  const doctors = [
    {
      name: 'Dr. Sarah Johnson',
      specialty: 'Pediatrician',
      experience: '15+ years',
      rating: 4.9,
      image: '/doctors/doctor-1.jpg'
    },
    {
      name: 'Dr. Michael Chen',
      specialty: 'Neonatologist',
      experience: '12+ years',
      rating: 4.8,
      image: '/doctors/doctor-2.jpg'
    },
    {
      name: 'Dr. Emily Rodriguez',
      specialty: 'Child Psychologist',
      experience: '10+ years',
      rating: 4.9,
      image: '/doctors/doctor-3.jpg'
    }
  ];

  const stats = [
    {
      value: m.stats_happy_children(),
      label: m.stats_happy_children_label(),
      icon: Users
    },
    {
      value: m.stats_expert_doctors(),
      label: m.stats_expert_doctors_label(),
      icon: Stethoscope
    },
    {
      value: m.stats_satisfaction(),
      label: m.stats_satisfaction_label(),
      icon: Heart
    },
    {
      value: m.stats_emergency(),
      label: m.stats_emergency_label(),
      icon: Clock
    }
  ];

  const testimonials = [
    {
      name: 'Ahmed Mansour',
      role: m.parent(),
      content: 'The care my daughter received was exceptional. The doctors are truly compassionate and professional.',
      rating: 5,
      image: '/testimonials/ahmed.jpg'
    },
    {
      name: 'Fatima El-Sayed',
      role: m.parent(),
      content: 'Best pediatric clinic in town! The vaccination program is well-organized and stress-free.',
      rating: 5,
      image: '/testimonials/fatima.jpg'
    },
    {
      name: 'Omar Abdelrahman',
      role: m.parent(),
      content: "Very professional team. My son's growth tracking has been meticulously monitored.",
      rating: 5,
      image: '/testimonials/omar.jpg'
    }
  ];

  const getLocalizedPath = (path: string) => {
    if (locale === 'en') return path;
    return `/${locale}${path}`;
  };

  return (
    <main className={`min-h-screen ${isRTL ? 'rtl' : 'ltr'}`}>
      {/* Hero Section */}
      <section className='relative overflow-hidden bg-linear-to-br from-blue-50 via-teal-50 to-green-50'>
        <div className='absolute inset-0 overflow-hidden'>
          <div className='absolute -top-40 -right-40 h-96 w-96 animate-pulse rounded-full bg-linear-to-br from-blue-200/30 to-teal-200/30 blur-3xl' />
          <div className='absolute -bottom-40 -left-40 h-96 w-96 animate-pulse rounded-full bg-linear-to-br from-purple-200/30 to-pink-200/30 blur-3xl delay-1000' />
          <div className='absolute top-1/2 left-1/2 h-125 w-125 -translate-x-1/2 -translate-y-1/2 rounded-full bg-linear-to-r from-teal-100/10 to-blue-100/10 blur-3xl' />
        </div>

        <div className='relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28'>
          <div className='grid items-center gap-12 lg:grid-cols-2 lg:gap-16'>
            {/* Left Content */}
            <div className='text-center lg:text-left'>
              <div className='mb-6 inline-flex animate-fade-in items-center gap-2 rounded-full bg-green-100 px-4 py-2'>
                <Heart className='h-4 w-4 animate-pulse text-green-600' />
                <span className='font-medium text-green-700 text-sm'>{m.hero_badge()}</span>
              </div>

              <h1 className='mb-6 font-bold text-4xl tracking-tight sm:text-5xl lg:text-6xl'>
                <span className='bg-linear-to-r from-blue-600 via-teal-600 to-green-600 bg-clip-text text-transparent'>
                  {m.hero_title()}
                </span>
                <br />
                <span className='text-gray-900'>{m.hero_subtitle()}</span>
              </h1>

              <p className='mx-auto mb-8 max-w-2xl text-gray-600 text-lg lg:mx-0'>{m.hero_description()}</p>

              <div
                className={`flex flex-wrap justify-center gap-4 lg:justify-start ${isRTL ? 'flex-row-reverse' : ''}`}
              >
                {!session?.user ? (
                  <>
                    <Button
                      asChild
                      className='bg-linear-to-r from-blue-600 to-teal-600 text-white shadow-lg transition-all duration-300 hover:shadow-xl'
                      size='lg'
                    >
                      <Link to={getLocalizedPath('/sign-up')}>
                        <Baby className={`h-5 w-5 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                        {m.book_appointment()}
                      </Link>
                    </Button>
                    <Button
                      asChild
                      className='border-2 hover:bg-gray-50'
                      size='lg'
                      variant='outline'
                    >
                      <Link to={getLocalizedPath('/about')}>
                        {m.learn_more()}
                        <ArrowRight className={`h-5 w-5 ${isRTL ? 'mr-2' : 'ml-2'}`} />
                      </Link>
                    </Button>
                  </>
                ) : (
                  <Button
                    asChild
                    className='bg-linear-to-r from-blue-600 to-teal-600 text-white shadow-lg hover:shadow-xl'
                    size='lg'
                  >
                    <Link to={getLocalizedPath('/dashboard')}>
                      {m.go_to_dashboard()}
                      <ArrowRight className={`h-5 w-5 ${isRTL ? 'mr-2' : 'ml-2'}`} />
                    </Link>
                  </Button>
                )}
              </div>

              {/* Trust Badges */}
              <div className='mt-8 flex flex-wrap items-center justify-center gap-6 lg:justify-start'>
                <div className='flex items-center gap-2'>
                  <Award className='h-5 w-5 text-yellow-500' />
                  <span className='text-gray-600 text-sm'>Board Certified</span>
                </div>
                <div className='flex items-center gap-2'>
                  <CheckCircle className='h-5 w-5 text-green-500' />
                  <span className='text-gray-600 text-sm'>ISO Certified</span>
                </div>
                <div className='flex items-center gap-2'>
                  <Star className='h-5 w-5 text-yellow-500' />
                  <span className='text-gray-600 text-sm'>4.9 Rating</span>
                </div>
              </div>
            </div>

            {/* Right Image */}
            <div className='relative'>
              <div className='absolute inset-0 bg-linear-to-r from-blue-400 to-teal-400 opacity-20 blur-2xl' />
              <div className='relative rounded-2xl bg-white p-4 shadow-2xl'>
                <img
                  alt={m.hero_title()}
                  className='h-auto w-full rounded-xl object-cover'
                  loading='eager'
                  onError={e => {
                    (e.target as HTMLImageElement).src = '/placeholder-doctor.jpg';
                  }}
                  src='/hero-doctor.jpg'
                />
                <div className='absolute -right-6 -bottom-6 rounded-2xl bg-white p-4 shadow-xl'>
                  <div className='flex items-center gap-3'>
                    <div className='flex -space-x-2'>
                      <Avatar className='h-10 w-10 border-2 border-white'>
                        <AvatarImage src='/avatar-1.jpg' />
                        <AvatarFallback>JD</AvatarFallback>
                      </Avatar>
                      <Avatar className='h-10 w-10 border-2 border-white'>
                        <AvatarImage src='/avatar-2.jpg' />
                        <AvatarFallback>ER</AvatarFallback>
                      </Avatar>
                      <Avatar className='h-10 w-10 border-2 border-white'>
                        <AvatarImage src='/avatar-3.jpg' />
                        <AvatarFallback>MC</AvatarFallback>
                      </Avatar>
                    </div>
                    <div>
                      <p className='font-semibold text-gray-900 text-sm'>Trusted by</p>
                      <p className='text-gray-600 text-xs'>{m.stats_happy_children()} families</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className='border-gray-100 border-b bg-white py-16'>
        <div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
          <div className='grid grid-cols-2 gap-8 md:grid-cols-4'>
            {stats.map(stat => (
              <div
                className='group text-center'
                key={stat.label}
              >
                <div className='mb-4 flex justify-center'>
                  <div className='rounded-full bg-linear-to-br from-blue-100 to-teal-100 p-3 transition-transform group-hover:scale-110'>
                    <stat.icon className='h-6 w-6 text-teal-600' />
                  </div>
                </div>
                <p className='font-bold text-3xl text-gray-900'>{stat.value}</p>
                <p className='text-gray-600 text-sm'>{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className='bg-gray-50 py-20'>
        <div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
          <div className='mb-12 text-center'>
            <Badge className='mb-4 bg-teal-100 text-teal-700'>{m.why_choose_us()}</Badge>
            <h2 className='mb-4 font-bold text-3xl text-gray-900 sm:text-4xl'>{m.comprehensive_pediatric_care()}</h2>
            <p className='mx-auto max-w-2xl text-gray-600'>{m.why_choose_us_desc()}</p>
          </div>

          <div className='grid gap-8 md:grid-cols-2 lg:grid-cols-4'>
            {features.map(feature => (
              <Card
                className='group transition-all duration-300 hover:-translate-y-1 hover:shadow-xl'
                key={feature.title}
              >
                <CardHeader>
                  <div
                    className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl ${feature.bgColor} transition-transform group-hover:scale-110`}
                  >
                    <feature.icon className={`h-6 w-6 ${feature.color}`} />
                  </div>
                  <CardTitle className='text-gray-900'>{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className='text-gray-600'>{feature.description}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className='bg-white py-20'>
        <div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
          <div className='mb-12 text-center'>
            <Badge className='mb-4 bg-blue-100 text-blue-700'>{m.our_services()}</Badge>
            <h2 className='mb-4 font-bold text-3xl text-gray-900 sm:text-4xl'>{m.complete_child_healthcare()}</h2>
            <p className='mx-auto max-w-2xl text-gray-600'>{m.our_services_desc()}</p>
          </div>

          <div className='grid gap-6 md:grid-cols-2 lg:grid-cols-3'>
            {services.map(service => (
              <div
                className='group flex items-start gap-4 rounded-xl p-4 transition-all hover:bg-gray-50'
                key={service.name}
              >
                <div className='rounded-lg bg-teal-100 p-3 transition-transform group-hover:scale-110'>
                  <service.icon className='h-5 w-5 text-teal-600' />
                </div>
                <div>
                  <h3 className='mb-1 font-semibold text-gray-900'>{service.name}</h3>
                  <p className='text-gray-600 text-sm'>{service.description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className='mt-12 text-center'>
            <Button
              asChild
              className='border-teal-600 text-teal-600 hover:bg-teal-50'
              variant='outline'
            >
              <Link to={getLocalizedPath('/dashboard/appointments')}>
                {m.view_all_services()}
                <ChevronRight className={`h-4 w-4 ${isRTL ? 'mr-2' : 'ml-2'}`} />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Doctors Section */}
      <section className='bg-linear-to-br from-blue-50 to-teal-50 py-20'>
        <div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
          <div className='mb-12 text-center'>
            <Badge className='mb-4 bg-purple-100 text-purple-700'>{m.expert_team()}</Badge>
            <h2 className='mb-4 font-bold text-3xl text-gray-900 sm:text-4xl'>{m.meet_specialists()}</h2>
            <p className='mx-auto max-w-2xl text-gray-600'>{m.meet_specialists_desc()}</p>
          </div>

          <div className='grid gap-8 md:grid-cols-2 lg:grid-cols-3'>
            {doctors.map(doctor => (
              <Card
                className='group overflow-hidden transition-all duration-300 hover:shadow-xl'
                key={doctor.name}
              >
                <div className='relative h-64 overflow-hidden'>
                  <img
                    alt={doctor.name}
                    className='h-full w-full object-cover transition-transform duration-300 group-hover:scale-105'
                    onError={e => {
                      (e.target as HTMLImageElement).src = '/placeholder-doctor.jpg';
                    }}
                    src={doctor.image}
                  />
                  <div className='absolute right-0 bottom-0 left-0 bg-linear-to-t from-black/60 to-transparent p-4'>
                    <div className='flex items-center gap-1 text-white'>
                      <Star className='h-4 w-4 fill-yellow-400 text-yellow-400' />
                      <span className='font-medium text-sm'>{doctor.rating}</span>
                    </div>
                  </div>
                </div>
                <CardHeader>
                  <CardTitle className='text-gray-900'>{doctor.name}</CardTitle>
                  <CardDescription className='font-medium text-teal-600'>{doctor.specialty}</CardDescription>
                  <div className='mt-2 flex items-center gap-2 text-gray-500 text-sm'>
                    <Clock className='h-4 w-4' />
                    <span>
                      {doctor.experience} {m.experience()}
                    </span>
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className='bg-white py-20'>
        <div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
          <div className='mb-12 text-center'>
            <Badge className='mb-4 bg-green-100 text-green-700'>{m.testimonials()}</Badge>
            <h2 className='mb-4 font-bold text-3xl text-gray-900 sm:text-4xl'>{m.what_parents_say()}</h2>
            <p className='mx-auto max-w-2xl text-gray-600'>{m.testimonials_desc()}</p>
          </div>

          <div className='grid gap-8 md:grid-cols-2 lg:grid-cols-3'>
            {testimonials.map(testimonial => (
              <Card
                className='relative overflow-hidden'
                key={testimonial.name}
              >
                <Quote className='absolute -top-4 -right-4 h-16 w-16 text-gray-100' />
                <CardHeader>
                  <div className='flex items-center gap-4'>
                    <Avatar className='h-12 w-12'>
                      <AvatarImage src={testimonial.image} />
                      <AvatarFallback>{testimonial.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className='font-semibold text-gray-900'>{testimonial.name}</p>
                      <p className='text-gray-500 text-sm'>{testimonial.role}</p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className='mb-3 flex gap-1'>
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <Star
                        className='h-4 w-4 fill-yellow-400 text-yellow-400'
                        key={`${testimonial.name}-star-${i}`}
                      />
                    ))}
                  </div>
                  <p className='text-gray-600 italic'>"{testimonial.content}"</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className='bg-linear-to-r from-blue-600 to-teal-600 py-20'>
        <div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
          <div className='relative overflow-hidden rounded-2xl bg-white/10 p-8 text-center text-white shadow-xl backdrop-blur-sm md:p-12'>
            <div className='absolute inset-0 opacity-10'>
              <div className='absolute -top-24 -right-24 h-64 w-64 rounded-full bg-linear-to-br from-white to-transparent' />
              <div className='absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-linear-to-br from-white to-transparent' />
            </div>

            <div className='relative'>
              <h2 className='mb-4 font-bold text-3xl'>{m.ready_to_give_best_care()}</h2>
              <p className='mx-auto mb-8 max-w-2xl text-blue-100'>{m.cta_description()}</p>
              <div className={`flex flex-wrap justify-center gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <Button
                  asChild
                  className='bg-white text-teal-600 hover:bg-gray-100'
                  size='lg'
                >
                  <Link to={getLocalizedPath('/dashboard/appointments')}>
                    <Calendar className={`h-5 w-5 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                    {m.book_appointment()}
                  </Link>
                </Button>
                <Button
                  asChild
                  className='border-2 border-white/30 bg-transparent text-white hover:bg-white/10'
                  size='lg'
                  variant='outline'
                >
                  <Link to={getLocalizedPath('/about')}>
                    <Phone className={`h-5 w-5 ${isRTL ? 'ml-2' : 'mr-2'}`} />
                    {m.contact_us()}
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className='bg-gray-900 text-white'>
        <div className='mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8'>
          <div className='grid gap-8 md:grid-cols-2 lg:grid-cols-4'>
            {/* About */}
            <div>
              <div className='mb-4 flex items-center gap-2'>
                <Baby className='h-8 w-8 text-teal-400' />
                <span className='font-bold text-xl'>{m.clinic_name()}</span>
              </div>
              <p className='text-gray-400 text-sm'>{m.footer_about()}</p>
              <div className='mt-4 flex gap-4'>
                <a
                  className='text-gray-400 transition-colors hover:text-teal-400'
                  href='/#'
                >
                  <Icons.facebook className='h-5 w-5' />
                </a>
                <a
                  className='text-gray-400 transition-colors hover:text-teal-400'
                  href='/#'
                >
                  <Icons.twitter className='h-5 w-5' />
                </a>
                <a
                  className='text-gray-400 transition-colors hover:text-teal-400'
                  href='/#'
                >
                  <Icons.instagram className='h-5 w-5' />
                </a>
                <a
                  className='text-gray-400 transition-colors hover:text-teal-400'
                  href='/#'
                >
                  <Icons.linkedin className='h-5 w-5' />
                </a>
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h3 className='mb-4 font-semibold text-lg'>{m.quick_links()}</h3>
              <ul className='space-y-2'>
                <li>
                  <Link
                    className='text-gray-400 transition-colors hover:text-teal-400'
                    params={{ locale: locale as 'en' | 'ar' }}
                    to='/about'
                  >
                    {m.about_us()}
                  </Link>
                </li>
                <li>
                  <Link
                    className='text-gray-400 transition-colors hover:text-teal-400'
                    to='/record/appointments'
                  >
                    {m.book_appointment()}
                  </Link>
                </li>
                <li>
                  <Link
                    className='text-gray-400 transition-colors hover:text-teal-400'
                    search={{ locale }}
                    to='/services'
                  >
                    {m.our_services_link()}
                  </Link>
                </li>
                <li>
                  <Link
                    className='text-gray-400 transition-colors hover:text-teal-400'
                    params={{ locale: locale as 'en' | 'ar' }}
                    to='/privacy-policy'
                  >
                    {m.privacy_policy()}
                  </Link>
                </li>
                <li>
                  <Link
                    className='text-gray-400 transition-colors hover:text-teal-400'
                    params={{ locale: locale as 'en' | 'ar' }}
                    to='/terms-of-service'
                  >
                    {m.terms_of_service()}
                  </Link>
                </li>
              </ul>
            </div>

            {/* Contact Info */}
            <div>
              <h3 className='mb-4 font-semibold text-lg'>{m.contact_info()}</h3>
              <ul className='space-y-3'>
                <li className='flex items-start gap-3'>
                  <MapPin className='mt-0.5 h-5 w-5 shrink-0 text-teal-400' />
                  <span className='text-gray-400 text-sm'>123 Healthcare Blvd, Medical District, Cairo, Egypt</span>
                </li>
                <li className='flex items-center gap-3'>
                  <Phone className='h-5 w-5 text-teal-400' />
                  <span className='text-gray-400 text-sm'>+20 123 456 7890</span>
                </li>
                <li className='flex items-center gap-3'>
                  <Mail className='h-5 w-5 text-teal-400' />
                  <span className='text-gray-400 text-sm'>info@smartclinic.com</span>
                </li>
              </ul>
            </div>

            {/* Working Hours */}
            <div>
              <h3 className='mb-4 font-semibold text-lg'>{m.working_hours()}</h3>
              <ul className='space-y-2 text-gray-400 text-sm'>
                <li className='flex justify-between'>
                  <span>{m.monday_friday()}</span>
                  <span>9:00 AM - 8:00 PM</span>
                </li>
                <li className='flex justify-between'>
                  <span>{m.saturday()}</span>
                  <span>10:00 AM - 4:00 PM</span>
                </li>
                <li className='flex justify-between'>
                  <span>{m.sunday()}</span>
                  <span>{m.closed()}</span>
                </li>
                <li className='mt-4 border-gray-800 border-t pt-4'>
                  <span className='text-teal-400'>{m.emergency()}</span>
                </li>
              </ul>
            </div>
          </div>

          <Separator className='my-8 bg-gray-800' />

          <div className='flex flex-col items-center justify-between gap-4 text-center md:flex-row'>
            <p className='text-gray-400 text-sm'>
              &copy; {new Date().getFullYear()} {m.clinic_name()}. {m.all_rights_reserved()}
            </p>
            <LocaleSwitcher />
          </div>
        </div>
      </footer>
    </main>
  );
}
