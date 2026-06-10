// routes/services.tsx

import { createFileRoute, Link } from '@tanstack/react-router';
import {
  Activity,
  ArrowRight,
  Award,
  Baby,
  BookOpen,
  Brain,
  Calendar,
  CheckCircle,
  Clock,
  Droplet,
  GraduationCap,
  Heart,
  Leaf,
  Mic,
  Moon,
  Phone,
  Ruler,
  Shield,
  Smile,
  Sparkles,
  Star,
  Stethoscope,
  Syringe,
  TrendingUp,
  Users
} from 'lucide-react';
import { useState } from 'react';

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getSession } from '@/lib/auth/functions';
import { getLocale } from '@/paraglide/runtime';

export const Route = createFileRoute('/(public)/services')({
  validateSearch: (search: Record<string, unknown>) => {
    return {
      locale: (search.locale as string) || 'en'
    };
  },
  beforeLoad: async ({ search }) => {
    const locale = search.locale || getLocale();
    const session = await getSession();
    return { session, locale, isRTL: locale === 'ar' };
  },
  component: ServicesPage
});

// Service Card Component
interface ServiceCardProps {
  icon: React.ElementType;
  title: string;
  description: string;
  features: string[];
  duration?: string;
  price?: string;
  popular?: boolean;
  category: string;
}

const ServiceCard = ({
  icon: Icon,
  title,
  description,
  features,
  duration,
  price,
  popular = false
}: ServiceCardProps) => {
  return (
    <Card
      className={`relative overflow-hidden transition-all duration-300 ${
        popular ? 'border-2 border-teal-500 shadow-xl' : 'hover:-translate-y-1 hover:shadow-xl'
      }`}
    >
      {popular && (
        <div className='absolute top-4 right-4'>
          <Badge className='bg-teal-500 text-white'>Most Popular</Badge>
        </div>
      )}
      <CardHeader>
        <div className='mb-4 inline-flex h-14 w-14 items-center justify-center rounded-xl bg-linear-to-br from-teal-100 to-blue-100'>
          <Icon className='h-7 w-7 text-teal-600' />
        </div>
        <CardTitle className='text-xl'>{title}</CardTitle>
        <CardDescription className='text-gray-600'>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className='space-y-4'>
          <div className='space-y-2'>
            {features.slice(0, 3).map((feature, index) => (
              <div
                className='flex items-center gap-2 text-sm'
                key={index}
              >
                <CheckCircle className='h-4 w-4 shrink-0 text-teal-500' />
                <span className='text-gray-600'>{feature}</span>
              </div>
            ))}
          </div>
          {(duration || price) && (
            <div className='flex items-center justify-between border-t pt-4'>
              {duration && (
                <div className='flex items-center gap-1 text-gray-500 text-sm'>
                  <Clock className='h-4 w-4' />
                  <span>{duration}</span>
                </div>
              )}
              {price && <p className='font-bold text-lg text-teal-600'>{price}</p>}
            </div>
          )}
          <Button
            asChild
            className='w-full'
            variant='outline'
          >
            <Link to='/record/appointments'>
              Book Now
              <ArrowRight className='ml-2 h-4 w-4' />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

// Specialty Doctor Component
interface SpecialtyDoctor {
  name: string;
  specialty: string;
  experience: string;
  image: string;
  education: string[];
  languages: string[];
}

const SpecialtyDoctors = ({ doctors }: { doctors: SpecialtyDoctor[] }) => {
  return (
    <div className='grid gap-6 md:grid-cols-2 lg:grid-cols-3'>
      {doctors.map(doctor => (
        <Card
          className='group overflow-hidden'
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
            <div className='absolute right-0 bottom-0 left-0 bg-linear-to-t from-black/70 to-transparent p-4'>
              <h4 className='font-semibold text-white'>{doctor.name}</h4>
              <p className='text-sm text-white/90'>{doctor.specialty}</p>
            </div>
          </div>
          <CardContent className='p-4'>
            <div className='mb-3 flex items-center gap-2 text-gray-600 text-sm'>
              <Star className='h-4 w-4 fill-yellow-400 text-yellow-400' />
              <span>{doctor.experience} experience</span>
            </div>
            <div className='mb-3'>
              <p className='font-medium text-gray-700 text-sm'>Education:</p>
              <ul className='mt-1 space-y-1'>
                {doctor.education.slice(0, 2).map((edu, idx) => (
                  <li
                    className='text-gray-600 text-xs'
                    key={idx}
                  >
                    • {edu}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className='font-medium text-gray-700 text-sm'>Languages:</p>
              <div className='mt-1 flex flex-wrap gap-1'>
                {doctor.languages.map(lang => (
                  <Badge
                    className='text-xs'
                    key={lang}
                    variant='secondary'
                  >
                    {lang}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

// FAQ Component
const FAQ = ({ faqs }: { faqs: Array<{ question: string; answer: string }> }) => {
  return (
    <Accordion
      className='w-full'
      collapsible
      type='single'
    >
      {faqs.map((faq, index) => (
        <AccordionItem
          key={index}
          value={`item-${index}`}
        >
          <AccordionTrigger className='text-left font-semibold'>{faq.question}</AccordionTrigger>
          <AccordionContent className='text-gray-600'>{faq.answer}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
};

// Main Services Page Component
function ServicesPage() {
  const [activeCategory, setActiveCategory] = useState('all');

  // Map services from loader if available, otherwise use defaults
  const pediatricServices = [
    {
      icon: Baby,
      title: 'Well-Child Visits',
      description: 'Comprehensive check-ups to monitor growth and development',
      features: ['Developmental screenings', 'Physical examinations', 'Vaccination updates', 'Parenting guidance'],
      duration: '30-45 min',
      price: '$150',
      category: 'pediatric'
    },
    {
      icon: Syringe,
      title: 'Vaccinations',
      description: 'Complete immunization schedule following WHO guidelines',
      features: ['Childhood vaccines', 'Travel vaccines', 'Flu shots', 'COVID-19 vaccines'],
      duration: '15-30 min',
      price: '$50-200',
      category: 'pediatric',
      popular: true
    },
    {
      icon: Heart,
      title: 'Sick Child Care',
      description: 'Prompt diagnosis and treatment for acute illnesses',
      features: ['Fever management', 'Respiratory infections', 'Stomach bugs', 'Ear infections'],
      duration: '20-30 min',
      price: '$120',
      category: 'pediatric'
    },
    {
      icon: Activity,
      title: 'Developmental Assessment',
      description: "Track your child's developmental milestones",
      features: ['Cognitive development', 'Motor skills', 'Speech and language', 'Social-emotional growth'],
      duration: '45-60 min',
      price: '$180',
      category: 'pediatric'
    },
    {
      icon: Stethoscope,
      title: 'Chronic Disease Management',
      description: 'Ongoing care for chronic conditions',
      features: ['Asthma management', 'Allergy treatment', 'Diabetes care', 'Autoimmune conditions'],
      duration: '30-45 min',
      price: '$160',
      category: 'pediatric'
    },
    {
      icon: Shield,
      title: 'Emergency Care',
      description: 'Same-day appointments for urgent medical needs',
      features: ['Injuries and wounds', 'Severe fever', 'Breathing difficulties', 'Dehydration'],
      duration: '15-30 min',
      price: '$200',
      category: 'pediatric'
    }
  ];

  // Map lactation services from loader if available
  const lactationServices = [
    {
      icon: Mic,
      title: 'Lactation Consultation',
      description: 'One-on-one support for breastfeeding challenges',
      features: ['Latch assessment', 'Positioning techniques', 'Milk supply evaluation', 'Pain management'],
      duration: '60-90 min',
      price: '$200',
      category: 'lactation',
      popular: true
    },
    {
      icon: Baby,
      title: 'Prenatal Breastfeeding Class',
      description: 'Prepare for successful breastfeeding before birth',
      features: ['Breastfeeding basics', 'Common challenges', 'Pumping guidance', 'Partner support'],
      duration: '2 hours',
      price: '$75',
      category: 'lactation'
    },
    {
      icon: Heart,
      title: 'Return to Work Support',
      description: 'Strategies for continuing breastfeeding after returning to work',
      features: ['Pumping schedules', 'Milk storage guidelines', 'Workplace advocacy', 'Transition planning'],
      duration: '45-60 min',
      price: '$150',
      category: 'lactation'
    },
    {
      icon: Users,
      title: 'Support Group',
      description: 'Weekly peer support for breastfeeding mothers',
      features: ['Group discussions', 'Weight checks', 'Peer support', 'Expert guidance'],
      duration: '90 min',
      price: '$25',
      category: 'lactation'
    },
    {
      icon: TrendingUp,
      title: 'Weight Check Clinic',
      description: 'Frequent weight monitoring for newborns',
      features: ['Pre/post feeding weights', 'Growth assessment', 'Feeding evaluation', 'Supplement planning'],
      duration: '20-30 min',
      price: '$60',
      category: 'lactation'
    },
    {
      icon: BookOpen,
      title: 'Pumping & Bottle Feeding',
      description: 'Expert guidance on expressing and bottle feeding',
      features: ['Pump selection', 'Proper flange fit', 'Bottle feeding techniques', 'Paced feeding'],
      duration: '45 min',
      price: '$130',
      category: 'lactation'
    }
  ];

  // Additional Specialized Services
  const specializedServices = [
    {
      icon: Brain,
      title: 'Behavioral Health',
      description: 'Mental health support for children and families',
      features: ['Anxiety management', 'ADHD evaluation', 'Parent-child therapy', 'Coping strategies'],
      duration: '50 min',
      price: '$175',
      category: 'specialized'
    },
    {
      icon: Moon,
      title: 'Sleep Consultation',
      description: 'Gentle sleep training for better rest',
      features: ['Sleep assessment', 'Customized plans', 'Night waking solutions', 'Nap scheduling'],
      duration: '60 min',
      price: '$190',
      category: 'specialized'
    },
    {
      icon: Droplet,
      title: 'Allergy Testing',
      description: 'Comprehensive allergy identification and management',
      features: ['Skin prick testing', 'Food allergies', 'Environmental allergies', 'Treatment plans'],
      duration: '45 min',
      price: '$250',
      category: 'specialized'
    },
    {
      icon: Ruler,
      title: 'Nutrition Counseling',
      description: 'Expert dietary guidance for optimal growth',
      features: ['Growth assessment', 'Meal planning', 'Picky eating solutions', 'Supplement guidance'],
      duration: '45 min',
      price: '$140',
      category: 'specialized'
    }
  ];

  const allServices = [...pediatricServices, ...lactationServices, ...specializedServices];

  const filteredServices =
    activeCategory === 'all' ? allServices : allServices.filter(s => s.category === activeCategory);

  // Specialty Doctors
  const pediatricDoctors: SpecialtyDoctor[] = [
    {
      name: 'Dr. Sarah Johnson',
      specialty: 'Pediatrician',
      experience: '15+ years',
      image: '/doctors/pediatric-1.jpg',
      education: [
        'MD - Harvard Medical School',
        "Residency - Boston Children's Hospital",
        'Fellowship - Pediatric Gastroenterology'
      ],
      languages: ['English', 'Spanish']
    },
    {
      name: 'Dr. Michael Chen',
      specialty: 'Neonatologist',
      experience: '12+ years',
      image: '/doctors/pediatric-2.jpg',
      education: [
        'MD - Johns Hopkins University',
        "Residency - Children's Hospital of Philadelphia",
        'Fellowship - Neonatal-Perinatal Medicine'
      ],
      languages: ['English', 'Mandarin']
    },
    {
      name: 'Dr. Emily Rodriguez',
      specialty: 'Developmental Pediatrician',
      experience: '10+ years',
      image: '/doctors/pediatric-3.jpg',
      education: [
        'MD - Stanford University',
        "Residency - Lucile Packard Children's Hospital",
        'Fellowship - Developmental-Behavioral Pediatrics'
      ],
      languages: ['English', 'Spanish']
    }
  ];

  const lactationConsultants: SpecialtyDoctor[] = [
    {
      name: 'Lisa Thompson',
      specialty: 'IBCLC Lactation Consultant',
      experience: '10+ years',
      image: '/doctors/lactation-1.jpg',
      education: ['IBCLC Certification', 'BS - Maternal Child Health', 'Breastfeeding Medicine Certificate'],
      languages: ['English']
    },
    {
      name: 'Maria Garcia',
      specialty: 'IBCLC, RN',
      experience: '8+ years',
      image: '/doctors/lactation-2.jpg',
      education: ['IBCLC Certification', 'BSN - Nursing', 'Lactation Specialist Training'],
      languages: ['English', 'Spanish']
    }
  ];

  // FAQs
  const generalFaqs = [
    {
      question: 'How do I schedule an appointment?',
      answer:
        'You can schedule an appointment online through our patient portal, call our office, or visit us in person. Same-day appointments are available for urgent concerns.'
    },
    {
      question: "What should I bring to my child's first visit?",
      answer:
        "Please bring your child's medical records, immunization history, insurance card, list of medications, and any relevant medical reports."
    },
    {
      question: 'Do you accept insurance?',
      answer:
        'Yes, we accept most major insurance plans. Please contact our billing department to verify your coverage before your appointment.'
    },
    {
      question: 'What is your cancellation policy?',
      answer: 'We require 24-hour notice for appointment cancellations. Late cancellations or no-shows may incur a fee.'
    }
  ];

  const lactationFaqs = [
    {
      question: 'When should I schedule a lactation consultation?',
      answer:
        'You can schedule prenatally (third trimester) or anytime after birth. Early support (first few days) is most effective for establishing successful breastfeeding.'
    },
    {
      question: 'How long does a typical consultation last?',
      answer:
        'Initial consultations are 60-90 minutes. Follow-up visits are typically 30-45 minutes depending on your needs.'
    },
    {
      question: 'Do you offer home visits?',
      answer: 'Yes, we offer home visits for an additional fee. Please inquire when scheduling.'
    },
    {
      question: 'Can I bring my partner or support person?',
      answer: 'Absolutely! Partner involvement is encouraged for better support at home.'
    }
  ];

  return (
    <div className='min-h-screen bg-gray-50'>
      {/* Hero Section */}
      <section className='relative overflow-hidden bg-linear-to-br from-teal-600 via-blue-600 to-purple-600 py-20 text-white'>
        <div className='absolute inset-0 opacity-10'>
          <div className='absolute top-0 left-0 h-96 w-96 rounded-full bg-white blur-3xl' />
          <div className='absolute right-0 bottom-0 h-96 w-96 rounded-full bg-white blur-3xl' />
        </div>
        <div className='relative mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8'>
          <Badge className='mb-4 bg-white/20 text-white'>Our Services</Badge>
          <h1 className='mb-6 font-bold text-4xl md:text-5xl lg:text-6xl'>Comprehensive Care for Every Stage</h1>
          <p className='mx-auto max-w-2xl text-blue-100 text-lg'>
            From newborn care to adolescent health, and specialized lactation support, we provide expert, compassionate
            care for your family's journey.
          </p>
          <div className='mt-8 flex flex-wrap justify-center gap-4'>
            <Button
              asChild
              className='bg-white text-teal-600 hover:bg-gray-100'
              size='lg'
            >
              <Link to='/record/appointments'>
                Book an Appointment
                <Calendar className='ml-2 h-5 w-5' />
              </Link>
            </Button>
            <Button
              asChild
              className='border-white/30 text-white hover:bg-white/10'
              size='lg'
              variant='outline'
            >
              <Link
                params={{ locale: 'en' }}
                to='/about'
              >
                Contact Us
                <Phone className='ml-2 h-5 w-5' />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Services Navigation */}
      <section className='sticky top-0 z-10 bg-white shadow-md'>
        <div className='mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8'>
          <div className='flex flex-wrap justify-center gap-2'>
            {['all', 'pediatric', 'lactation', 'specialized'].map(category => (
              <Button
                className='capitalize'
                key={category}
                onClick={() => setActiveCategory(category)}
                variant={activeCategory === category ? 'default' : 'outline'}
              >
                {category === 'all' ? 'All Services' : category}
              </Button>
            ))}
          </div>
        </div>
      </section>

      {/* Services Grid */}
      <section className='py-16'>
        <div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
          <div className='mb-12 text-center'>
            <h2 className='mb-4 font-bold text-3xl text-gray-900 md:text-4xl'>
              {activeCategory === 'all' && 'All Our Services'}
              {activeCategory === 'pediatric' && 'Pediatric Services'}
              {activeCategory === 'lactation' && 'Lactation Support Services'}
              {activeCategory === 'specialized' && 'Specialized Care Services'}
            </h2>
            <p className='mx-auto max-w-2xl text-gray-600'>
              {activeCategory === 'all' && "Expert medical care tailored to your child's needs"}
              {activeCategory === 'pediatric' && 'Comprehensive medical care from birth to adolescence'}
              {activeCategory === 'lactation' && 'Expert breastfeeding support for every journey'}
              {activeCategory === 'specialized' && 'Advanced care for specific health needs'}
            </p>
          </div>

          <div className='grid gap-8 md:grid-cols-2 lg:grid-cols-3'>
            {filteredServices.map((service, index) => (
              <ServiceCard
                key={index}
                {...service}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Pediatric Tabs Section */}
      <section className='bg-white py-16'>
        <div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
          <Tabs
            className='w-full'
            defaultValue='pediatric'
          >
            <TabsList className='grid w-full grid-cols-2 lg:w-100'>
              <TabsTrigger value='pediatric'>Pediatric Care</TabsTrigger>
              <TabsTrigger value='lactation'>Lactation Support</TabsTrigger>
            </TabsList>

            <TabsContent
              className='mt-8'
              value='pediatric'
            >
              <div className='grid gap-12 lg:grid-cols-2'>
                <div>
                  <h3 className='mb-4 font-bold text-2xl text-gray-900'>Expert Pediatric Care</h3>
                  <p className='mb-6 text-gray-600'>
                    Our board-certified pediatricians provide comprehensive medical care for children from birth through
                    adolescence. We focus on preventive care, early intervention, and building healthy habits that last
                    a lifetime.
                  </p>
                  <div className='space-y-4'>
                    <div className='flex items-start gap-3'>
                      <Award className='mt-1 h-5 w-5 text-teal-500' />
                      <div>
                        <h4 className='font-semibold'>Board Certified</h4>
                        <p className='text-gray-600 text-sm'>
                          All our pediatricians are board-certified with years of experience
                        </p>
                      </div>
                    </div>
                    <div className='flex items-start gap-3'>
                      <Clock className='mt-1 h-5 w-5 text-teal-500' />
                      <div>
                        <h4 className='font-semibold'>Same-Day Appointments</h4>
                        <p className='text-gray-600 text-sm'>Available for urgent concerns and sick visits</p>
                      </div>
                    </div>
                    <div className='flex items-start gap-3'>
                      <Users className='mt-1 h-5 w-5 text-teal-500' />
                      <div>
                        <h4 className='font-semibold'>Continuity of Care</h4>
                        <p className='text-gray-600 text-sm'>See the same provider for consistent, personalized care</p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className='rounded-2xl bg-teal-50 p-8'>
                  <h4 className='mb-4 font-semibold text-xl'>Why Parents Choose Us</h4>
                  <div className='space-y-3'>
                    {[
                      { label: 'Patient Satisfaction', value: 98 },
                      { label: 'Same-Day Availability', value: 95 },
                      { label: 'Wait Time Under', value: 15, suffix: 'min' }
                    ].map(stat => (
                      <div key={stat.label}>
                        <div className='flex justify-between text-sm'>
                          <span>{stat.label}</span>
                          <span className='font-semibold'>
                            {stat.value}
                            {stat.suffix === 'min' ? ' min' : '%'}
                          </span>
                        </div>
                        <Progress
                          className='h-2'
                          value={stat.value}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className='mt-12'>
                <h3 className='mb-6 text-center font-bold text-2xl text-gray-900'>Meet Our Pediatric Team</h3>
                <SpecialtyDoctors doctors={pediatricDoctors} />
              </div>
            </TabsContent>

            <TabsContent
              className='mt-8'
              value='lactation'
            >
              <div className='grid gap-12 lg:grid-cols-2'>
                <div>
                  <h3 className='mb-4 font-bold text-2xl text-gray-900'>Expert Lactation Support</h3>
                  <p className='mb-6 text-gray-600'>
                    Our IBCLC-certified lactation consultants provide compassionate, evidence-based support for all your
                    breastfeeding needs. Whether you're a first-time parent or experienced, we're here to help.
                  </p>
                  <div className='space-y-4'>
                    <div className='flex items-start gap-3'>
                      <GraduationCap className='mt-1 h-5 w-5 text-teal-500' />
                      <div>
                        <h4 className='font-semibold'>IBCLC Certified</h4>
                        <p className='text-gray-600 text-sm'>Highest level of certification in lactation consulting</p>
                      </div>
                    </div>
                    <div className='flex items-start gap-3'>
                      <Heart className='mt-1 h-5 w-5 text-teal-500' />
                      <div>
                        <h4 className='font-semibold'>Non-Judgmental Support</h4>
                        <p className='text-gray-600 text-sm'>Every feeding journey is unique and respected</p>
                      </div>
                    </div>
                    <div className='flex items-start gap-3'>
                      <Sparkles className='mt-1 h-5 w-5 text-teal-500' />
                      <div>
                        <h4 className='font-semibold'>Telehealth Options</h4>
                        <p className='text-gray-600 text-sm'>Virtual consultations available for convenience</p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className='rounded-2xl bg-purple-50 p-8'>
                  <h4 className='mb-4 font-semibold text-xl'>Success Stories</h4>
                  <div className='space-y-4'>
                    {[
                      { text: '95% of clients meet their breastfeeding goals', icon: Star },
                      { text: '92% report improved feeding within 2 sessions', icon: TrendingUp },
                      { text: '98% would recommend our services', icon: Smile }
                    ].map((story, idx) => (
                      <div
                        className='flex items-center gap-3'
                        key={idx}
                      >
                        <story.icon className='h-5 w-5 text-purple-500' />
                        <span className='text-gray-700'>{story.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className='mt-12'>
                <h3 className='mb-6 text-center font-bold text-2xl text-gray-900'>Meet Our Lactation Consultants</h3>
                <SpecialtyDoctors doctors={lactationConsultants} />
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </section>

      {/* FAQ Section */}
      <section className='bg-gray-50 py-16'>
        <div className='mx-auto max-w-4xl px-4 sm:px-6 lg:px-8'>
          <div className='mb-12 text-center'>
            <Badge className='mb-4 bg-teal-100 text-teal-700'>FAQs</Badge>
            <h2 className='mb-4 font-bold text-3xl text-gray-900'>Frequently Asked Questions</h2>
            <p className='text-gray-600'>Find answers to common questions about our services</p>
          </div>

          <Tabs
            className='w-full'
            defaultValue='general'
          >
            <TabsList className='grid w-full grid-cols-2'>
              <TabsTrigger value='general'>General Questions</TabsTrigger>
              <TabsTrigger value='lactation'>Lactation FAQs</TabsTrigger>
            </TabsList>
            <TabsContent
              className='mt-6'
              value='general'
            >
              <FAQ faqs={generalFaqs} />
            </TabsContent>
            <TabsContent
              className='mt-6'
              value='lactation'
            >
              <FAQ faqs={lactationFaqs} />
            </TabsContent>
          </Tabs>
        </div>
      </section>

      {/* CTA Section */}
      <section className='bg-linear-to-r from-teal-600 to-blue-600 py-16'>
        <div className='mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8'>
          <h2 className='mb-4 font-bold text-3xl text-white md:text-4xl'>Ready to Give Your Child the Best Care?</h2>
          <p className='mb-8 text-lg text-teal-100'>
            Schedule an appointment today and experience compassionate, expert care
          </p>
          <div className='flex flex-wrap justify-center gap-4'>
            <Button
              asChild
              className='bg-white text-teal-600 hover:bg-gray-100'
              size='lg'
            >
              <Link to='/record/appointments'>
                Book Appointment
                <Calendar className='ml-2 h-5 w-5' />
              </Link>
            </Button>
            <Button
              asChild
              className='border-white/30 text-white hover:bg-white/10'
              size='lg'
              variant='outline'
            >
              <Link
                params={{ locale: 'en' }}
                to='/about'
              >
                Contact Our Team
                <Phone className='ml-2 h-5 w-5' />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Insurance Notice */}
      <section className='bg-white py-8'>
        <div className='mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8'>
          <div className='flex flex-wrap items-center justify-center gap-6'>
            <div className='flex items-center gap-2'>
              <Shield className='h-5 w-5 text-teal-500' />
              <span className='text-gray-600'>Most Major Insurances Accepted</span>
            </div>
            <Separator
              className='h-6'
              orientation='vertical'
            />
            <div className='flex items-center gap-2'>
              <Leaf className='h-5 w-5 text-teal-500' />
              <span className='text-gray-600'>Flexible Payment Plans Available</span>
            </div>
            <Separator
              className='h-6'
              orientation='vertical'
            />
            <div className='flex items-center gap-2'>
              <Clock className='h-5 w-5 text-teal-500' />
              <span className='text-gray-600'>24/7 Online Scheduling</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
