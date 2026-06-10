// src/routes/patient/index.tsx
import { createFileRoute, Link, redirect } from '@tanstack/react-router';
import { Briefcase, BriefcaseBusiness, BriefcaseMedical } from 'lucide-react';
import { Suspense } from 'react';

import { AppointmentChart } from '@/components/charts/appointment-chart';
import { StatSummary } from '@/components/charts/stat-summary';
import { PatientRatingContainer } from '@/components/patient-rating-container';
import { StatCard } from '@/components/stat-card';
import { RecentAppointments } from '@/components/tables/recent-appointment';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getSession } from '@/lib/auth/functions';
import { getPatientDashboardStatistics } from '@/server/patient';

import type { Appointment } from '../../../types/interfaces';

export const Route = createFileRoute('/(protected)/patient/')({
  beforeLoad: async () => {
    const session = await getSession();
    if (!session?.user) {
      throw redirect({ to: '/sign-in' });
    }
  },
  loader: async () => {
    const session = await getSession();
    const userId = session?.user?.id;

    if (!userId) {
      return { dashboardData: null };
    }

    const result = await getPatientDashboardStatistics({ data: { id: userId } });

    if (!result.success) {
      // Redirect to registration if patient profile doesn't exist
      if (result.error?.includes('Patient profile not found')) {
        throw redirect({ to: '/patient/registration' });
      }
      return { dashboardData: null };
    }

    return { dashboardData: result.data };
  },
  component: PatientDashboard,
  pendingComponent: PatientDashboardSkeleton,
  errorComponent: ({ error }) => (
    <div className='flex h-full items-center justify-center rounded-lg bg-red-50 p-8'>
      <div className='text-center'>
        <h2 className='mb-2 font-semibold text-red-600 text-xl'>Failed to load dashboard</h2>
        <p className='text-gray-600'>{error.message}</p>
        <Link
          className='mt-4 inline-block rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700'
          search={{ locale: 'en' }}
          to='/'
        >
          Go Home
        </Link>
      </div>
    </div>
  )
});

function PatientDashboard() {
  const { dashboardData } = Route.useLoaderData();

  if (!dashboardData) {
    return (
      <div className='flex h-full items-center justify-center rounded-xl bg-yellow-50 p-8'>
        <div className='text-center'>
          <h2 className='mb-2 font-semibold text-xl text-yellow-600'>No Data Available</h2>
          <p className='text-gray-600'>Unable to load dashboard data.</p>
        </div>
      </div>
    );
  }

  const { patient, appointmentCounts, last5Records, totalAppointments, availableDoctors, monthlyData } = dashboardData;

  const cardData = [
    {
      title: 'appointments',
      value: totalAppointments || 0,
      icon: Briefcase,
      className: 'bg-blue-600/15',
      iconClassName: 'bg-blue-600/25 text-blue-600',
      note: 'Total appointments'
    },
    {
      title: 'cancelled',
      value: appointmentCounts?.CANCELLED || 0,
      icon: Briefcase,
      className: 'bg-rose-600/15',
      iconClassName: 'bg-rose-600/25 text-rose-600',
      note: 'Cancelled Appointments'
    },
    {
      title: 'pending',
      value: (appointmentCounts?.PENDING || 0) + (appointmentCounts?.SCHEDULED || 0),
      icon: BriefcaseBusiness,
      className: 'bg-yellow-600/15',
      iconClassName: 'bg-yellow-600/25 text-yellow-600',
      note: 'Pending Appointments'
    },
    {
      title: 'completed',
      value: appointmentCounts?.COMPLETED || 0,
      icon: BriefcaseMedical,
      className: 'bg-emerald-600/15',
      iconClassName: 'bg-emerald-600/25 text-emerald-600',
      note: 'Successful appointments'
    }
  ];

  return (
    <div className='flex flex-col gap-6 rounded-xl px-3 py-6 xl:flex-row'>
      {/* LEFT COLUMN */}
      <div className='w-full xl:w-[69%]'>
        {/* Welcome Section */}
        <div className='mb-8 rounded-xl bg-white p-4'>
          <div className='mb-4 flex items-center justify-between'>
            <h1 className='font-semibold text-lg xl:text-2xl'>Welcome {patient?.firstName || 'Patient'}</h1>

            <div className='space-x-2'>
              <Button size='sm'>{new Date().getFullYear()}</Button>
              <Button
                asChild
                className='hover:underline'
                size='sm'
                variant='outline'
              >
                <Link
                  params={{ id: 'self' }}
                  to='/patient/$id'
                >
                  View Profile
                </Link>
              </Button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className='flex flex-wrap gap-5'>
            {cardData.map(el => (
              <StatCard
                className={el.className}
                icon={el.icon}
                iconClassName={el.iconClassName}
                key={el.title}
                link='#'
                note={el.note}
                title={el.title}
                value={el.value}
              />
            ))}
          </div>
        </div>

        {/* Appointment Chart */}
        <div className='h-[500px]'>
          <AppointmentChart data={monthlyData || []} />
        </div>

        {/* Recent Appointments Table */}
        <div className='mt-8 rounded-xl bg-white p-4'>
          <RecentAppointments data={(last5Records as unknown as Appointment[]) || []} />
        </div>
      </div>

      {/* RIGHT COLUMN */}
      <div className='w-full xl:w-[30%]'>
        {/* Stat Summary Chart */}
        <div className='mb-8 h-[450px] w-full'>
          <StatSummary
            data={appointmentCounts || {}}
            total={totalAppointments || 0}
          />
        </div>

        {/* Available Doctors */}
        <div className='mb-8 rounded-xl bg-white p-4'>
          <h2 className='mb-4 font-semibold text-lg'>Available Doctors</h2>
          {availableDoctors && availableDoctors.length > 0 ? (
            <div className='space-y-3'>
              {availableDoctors.slice(0, 3).map(doctor => (
                <div
                  className='flex items-center gap-3 rounded-lg border p-3'
                  key={doctor.id}
                >
                  <div className='h-10 w-10 rounded-full bg-blue-100' />
                  <div>
                    <p className='font-medium'>{doctor.name}</p>
                    <p className='text-gray-500 text-sm'>{doctor.specialization}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className='text-center text-gray-500'>No doctors available today</p>
          )}
          <Link
            className='mt-3 block text-center text-blue-600 text-sm hover:underline'
            to='/record/doctors'
          >
            View all doctors →
          </Link>
        </div>

        {/* Patient Ratings */}
        <Suspense fallback={<RatingsSkeleton />}>
          <PatientRatingContainer />
        </Suspense>
      </div>
    </div>
  );
}

// Skeleton Component
function PatientDashboardSkeleton() {
  return (
    <div className='flex flex-col gap-6 rounded-xl px-3 py-6 xl:flex-row'>
      <div className='w-full xl:w-[69%]'>
        <Skeleton className='mb-8 h-40 w-full rounded-xl' />
        <Skeleton className='h-[500px] w-full rounded-xl' />
        <Skeleton className='mt-8 h-64 w-full rounded-xl' />
      </div>
      <div className='w-full xl:w-[30%]'>
        <Skeleton className='mb-8 h-[450px] w-full rounded-xl' />
        <Skeleton className='mb-8 h-64 w-full rounded-xl' />
        <Skeleton className='h-96 w-full rounded-xl' />
      </div>
    </div>
  );
}

function RatingsSkeleton() {
  return (
    <div className='space-y-3'>
      {[1, 2, 3].map(i => (
        <Skeleton
          className='h-24 w-full rounded-lg'
          key={i}
        />
      ))}
    </div>
  );
}
