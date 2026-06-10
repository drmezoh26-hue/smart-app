// app/routes/(protected)/doctor.tsx

import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Link, redirect } from '@tanstack/react-router';
import { BriefcaseBusiness, BriefcaseMedical, User, Users } from 'lucide-react';

import { AvailableDoctors } from '@/components/available-doctor';
import { AppointmentChart } from '@/components/charts/appointment-chart';
import { emptyAppointmentCounts, StatSummary } from '@/components/charts/stat-summary';
import { StatCard } from '@/components/stat-card';
import { RecentAppointments } from '@/components/tables/recent-appointment';
import { Button } from '@/components/ui/button';
import { getAvailableDoctors, getDoctorDashboardStats } from '@/server/doctor';
import type { Appointment, Doctor } from '@/types/interfaces';

import { getSession } from '../../lib/auth/functions';

interface DashboardStats {
  totalPatient: number;
  totalNurses: number;
  totalAppointment: number;
  appointmentCounts: Record<string, number>;
  monthlyData: Array<{ name: string; appointment: number; completed: number }>;
  last5Records: Appointment[];
  availableDoctors: Doctor[];
}

// Define AvailableDoctor type based on what AvailableDoctors component expects
interface AvailableDoctor {
  id: string;
  name: string;
  specialization: string;
  img: string | null;
  workingDays?: Array<{
    day: string;
    startTime: string;
    closeTime: string;
  }>;
}

type LoaderData = {
  user: {
    id: string;
    name?: string | null;
    firstName?: string | null;
    role?: string | null;
  };
  dashboardStats: DashboardStats | null;
  availableDoctorsData: Awaited<ReturnType<typeof getAvailableDoctors>>;
};

// Route definition
export const Route = createFileRoute('/(protected)/doctor')({
  component: DoctorDashboard,
  loader: async () => {
    // Check authentication using Better-Auth
    const session = await getSession();

    if (!session) {
      throw redirect({
        to: '/sign-in',
        search: {
          redirect: '/doctor'
        }
      });
    }

    // Verify user has doctor role
    const userRole = session?.user?.role;
    if (userRole !== 'doctor' && userRole !== 'admin') {
      throw redirect({
        to: '/',
        search: { locale: 'en' }
      });
    }

    // Prefetch dashboard data
    const [dashboardStatsResult, availableDoctorsData] = await Promise.all([
      getDoctorDashboardStats(),
      getAvailableDoctors()
    ]);

    return {
      user: session.user,
      dashboardStats: dashboardStatsResult.success ? dashboardStatsResult.data : null,
      availableDoctorsData
    };
  }
});

function DoctorDashboard() {
  const loaderData = Route.useLoaderData() as LoaderData;

  const user = loaderData?.user;
  const initialDashboardStats = loaderData?.dashboardStats;
  const initialAvailableDoctors = loaderData?.availableDoctorsData;

  // Query for real-time data updates (optional)
  const { data: liveDashboardStats } = useQuery<DashboardStats | null>({
    queryKey: ['doctorDashboardStats'],
    queryFn: async () => {
      const result = await getDoctorDashboardStats();
      return result.success ? (result.data as unknown as DashboardStats) : null;
    },
    initialData: initialDashboardStats,
    refetchInterval: 30000 // Refetch every 30 seconds
  });

  const { data: liveAvailableDoctorsResult } = useQuery({
    queryKey: ['availableDoctors'],
    queryFn: async () => getAvailableDoctors(),
    initialData: initialAvailableDoctors,
    refetchInterval: 60000 // Refetch every minute
  });

  // Process available doctors data to match AvailableDoctor type
  let availableDoctors: AvailableDoctor[] = [];

  if (liveAvailableDoctorsResult?.success && liveAvailableDoctorsResult.data) {
    // Map the data to ensure it matches the AvailableDoctor type
    availableDoctors = liveAvailableDoctorsResult.data.map(doctor => ({
      id: doctor.id,
      name: doctor.name,
      specialization: doctor.specialization,
      img: doctor.img ?? null, // Convert undefined to null
      workingDays: doctor.workingDays
    }));
  }

  const {
    totalPatient = 0,
    totalNurses = 0,
    totalAppointment = 0,
    appointmentCounts = {},
    monthlyData = [],
    last5Records = []
  } = liveDashboardStats || {};

  const cardData = [
    {
      title: 'Patients',
      value: totalPatient,
      icon: Users,
      className: 'bg-blue-600/15',
      iconClassName: 'bg-blue-600/25 text-blue-600',
      note: 'Total patients',
      link: '/record/patients'
    },
    {
      title: 'Nurses',
      value: totalNurses,
      icon: User,
      className: 'bg-rose-600/15',
      iconClassName: 'bg-rose-600/25 text-rose-600',
      note: 'Total nurses',
      link: '' // maybe add link if you have
    },
    {
      title: 'Appointments',
      value: totalAppointment,
      icon: BriefcaseBusiness,
      className: 'bg-yellow-600/15',
      iconClassName: 'bg-yellow-600/25 text-yellow-600',
      note: 'Total appointments',
      link: '/record/appointments'
    },
    {
      title: 'Consultation',
      value: appointmentCounts?.COMPLETED ?? 0,
      icon: BriefcaseMedical,
      className: 'bg-emerald-600/15',
      iconClassName: 'bg-emerald-600/25 text-emerald-600',
      note: 'Total consultation',
      link: '/record/appointments'
    }
  ];

  return (
    <div className='flex flex-col gap-6 rounded-xl px-3 py-6 xl:flex-row'>
      {/* LEFT */}
      <div className='w-full xl:w-[69%]'>
        <div className='mb-8 rounded-xl bg-white p-4'>
          <div className='mb-6 flex items-center justify-between'>
            <h1 className='font-semibold text-lg xl:text-2xl'>
              Welcome, Dr. {user?.firstName || user?.name?.split(' ')[0]}
            </h1>
            <Button
              asChild
              size='sm'
              variant='outline'
            >
              <Link
                params={{ id: user?.id as string }}
                to='/record/doctors/$id'
              >
                View profile
              </Link>
            </Button>
          </div>

          <div className='flex w-full flex-wrap gap-2'>
            {cardData.map(el => (
              <StatCard
                className={el.className}
                icon={el.icon}
                iconClassName={el.iconClassName}
                key={el.title}
                link={el.link}
                note={el.note}
                title={el.title}
                value={el.value ?? 0}
              />
            ))}
          </div>
        </div>

        <div className='h-125'>
          <AppointmentChart data={monthlyData ?? []} />
        </div>

        <div className='mt-8 rounded-xl bg-white p-4'>
          <RecentAppointments data={(last5Records as unknown as Appointment[]) ?? []} />
        </div>
      </div>

      {/* RIGHT */}
      <div className='w-full xl:w-[30%]'>
        <div className='h-112.5 w-full'>
          <StatSummary
            data={appointmentCounts ?? emptyAppointmentCounts}
            total={totalAppointment ?? 0}
          />
        </div>

        {/** biome-ignore lint/suspicious/noExplicitAny: <ok> */}
        <AvailableDoctors data={availableDoctors as unknown as any[]} />
      </div>
    </div>
  );
}
