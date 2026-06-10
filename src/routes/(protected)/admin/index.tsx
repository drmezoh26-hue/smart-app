// src/routes/admin/index.tsx
import { createFileRoute, Link, redirect } from '@tanstack/react-router';
import { BriefcaseBusiness, BriefcaseMedical, User, Users } from 'lucide-react';

import { AvailableDoctors } from '@/components/available-doctor';
import { AppointmentChart } from '@/components/charts/appointment-chart';
import { emptyAppointmentCounts, StatSummary } from '@/components/charts/stat-summary';
import { StatCard } from '@/components/stat-card';
import { RecentAppointments } from '@/components/tables/recent-appointment';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getSession } from '@/lib/auth/functions';
import { getAdminDashboardStatsFn } from '@/server/admin';
import type { Appointment, AvailableDoctor } from '@/types/interfaces';

export const Route = createFileRoute('/(protected)/admin/')({
  beforeLoad: async () => {
    const session = await getSession();
    const role = session?.user?.role?.toLowerCase();

    if (!session) {
      throw redirect({ to: '/sign-in' });
    }

    if (role !== 'admin') {
      throw redirect({ to: role === 'doctor' ? '/doctor' : '/patient' });
    }
  },
  loader: async () => {
    const result = await getAdminDashboardStatsFn();
    if (!result.success) {
      throw new Error(result.message || 'Failed to load dashboard data');
    }
    return {
      stats: result
    };
  },
  component: AdminDashboard,
  pendingComponent: AdminDashboardSkeleton,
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

function AdminDashboard() {
  const { stats } = Route.useLoaderData();

  const {
    availableDoctors,
    last5Records,
    appointmentCounts,
    monthlyData,
    totalDoctors,
    totalPatient,
    totalAppointments
  } = stats;

  const cardData = [
    {
      title: 'Patients',
      value: totalPatient || 0,
      icon: Users,
      className: 'bg-blue-600/15',
      iconClassName: 'bg-blue-600/25 text-blue-600',
      note: 'Total registered patients',
      link: '/record/patients'
    },
    {
      title: 'Doctors',
      value: totalDoctors || 0,
      icon: User,
      className: 'bg-rose-600/15',
      iconClassName: 'bg-rose-600/25 text-rose-600',
      note: 'Total doctors',
      link: '/record/doctors'
    },
    {
      title: 'Appointments',
      value: totalAppointments || 0,
      icon: BriefcaseBusiness,
      className: 'bg-yellow-600/15',
      iconClassName: 'bg-yellow-600/25 text-yellow-600',
      note: 'Total appointments',
      link: '/record/appointments'
    },
    {
      title: 'Consultation',
      value: appointmentCounts?.COMPLETED || 0,
      icon: BriefcaseMedical,
      className: 'bg-emerald-600/15',
      iconClassName: 'bg-emerald-600/25 text-emerald-600',
      note: 'Completed consultations',
      link: '/record/appointments?status=COMPLETED'
    }
  ];

  return (
    <div className='flex flex-col gap-6 rounded-xl px-3 py-6 xl:flex-row'>
      {/* LEFT COLUMN */}
      <div className='w-full xl:w-[69%]'>
        {/* Statistics Cards */}
        <div className='mb-8 rounded-xl bg-white p-4'>
          <div className='mb-4 flex items-center justify-between'>
            <h1 className='font-semibold text-lg'>Statistics Overview</h1>
            <Button
              size='sm'
              variant='outline'
            >
              {new Date().getFullYear()}
            </Button>
          </div>

          <div className='flex flex-wrap gap-5'>
            {cardData.map(el => (
              <StatCard
                className={el.className}
                icon={el.icon}
                iconClassName={el.iconClassName}
                key={el.title}
                link={el.link}
                note={el.note}
                title={el.title}
                value={el.value}
              />
            ))}
          </div>
        </div>

        {/* Appointment Chart */}
        <div className='h-125'>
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
            data={appointmentCounts || emptyAppointmentCounts}
            title='Appointment Summary'
            total={totalAppointments || 0}
            viewAllLink='/record/appointments'
          />
        </div>

        {/* Available Doctors */}
        <AvailableDoctors data={(availableDoctors as unknown as AvailableDoctor[]) || []} />
      </div>
    </div>
  );
}

// Skeleton Component
function AdminDashboardSkeleton() {
  return (
    <div className='flex flex-col gap-6 rounded-xl px-3 py-6 xl:flex-row'>
      <div className='w-full xl:w-[69%]'>
        <Skeleton className='mb-8 h-40 w-full rounded-xl' />
        <Skeleton className='h-125 w-full rounded-xl' />
        <Skeleton className='mt-8 h-64 w-full rounded-xl' />
      </div>
      <div className='w-full xl:w-[30%]'>
        <Skeleton className='mb-8 h-112.5 w-full rounded-xl' />
        <Skeleton className='h-64 w-full rounded-xl' />
      </div>
    </div>
  );
}
