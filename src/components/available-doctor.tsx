'use client';

import { Link } from '@tanstack/react-router';

import { useSession } from '#/lib/auth/client';
import { daysOfWeek } from '#/utils';
import type { AvailableDoctor, WorkingDays } from '@/types/interfaces';

import { ProfileImage } from './profile-image';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Skeleton } from './ui/skeleton';

interface DataProps {
  data: AvailableDoctor[];
  isLoading?: boolean;
}

const getToday = () => {
  const today = new Date().getDay();
  return daysOfWeek[today];
};

const todayDay = getToday();

export const availableDays = ({ data }: { data: WorkingDays[] }) => {
  const isTodayWorkingDay = data?.find(dayObj => dayObj?.day?.toLowerCase() === todayDay);

  return isTodayWorkingDay ? `${isTodayWorkingDay?.startTime} - ${isTodayWorkingDay?.closeTime}` : 'Not Available';
};

export const AvailableDoctors = ({ data, isLoading }: DataProps) => {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';

  if (isLoading) {
    return (
      <div className='rounded-xl bg-white p-4'>
        <div className='mb-6 flex items-center justify-between'>
          <Skeleton className='h-7 w-48' />
          <Skeleton className='h-9 w-24' />
        </div>
        <div className='flex flex-col gap-5 md:flex-row md:flex-wrap md:gap-6'>
          {[1, 2, 3].map(i => (
            <Card
              className='flex w-full gap-4 border-none p-4 md:w-75 xl:w-full'
              key={i}
            >
              <Skeleton className='h-14 w-14 rounded-full' />
              <div className='flex-1 space-y-2'>
                <Skeleton className='h-5 w-32' />
                <Skeleton className='h-4 w-24' />
                <Skeleton className='h-3 w-28' />
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className='rounded-xl bg-white p-4'>
        <div className='mb-6 flex items-center justify-between'>
          <h1 className='font-semibold text-lg'>Available Doctors</h1>
          {isAdmin && (
            <Button
              asChild
              variant='outline'
            >
              <Link to='/record/doctors'>View all</Link>
            </Button>
          )}
        </div>
        <div className='py-8 text-center text-gray-500'>No doctors available today</div>
      </div>
    );
  }

  return (
    <div className='rounded-xl bg-white p-4'>
      <div className='mb-6 flex items-center justify-between'>
        <h1 className='font-semibold text-lg'>Available Doctors</h1>

        {isAdmin && (
          <Button
            asChild
            className='disabled:cursor-not-allowed disabled:text-gray-200'
            disabled={data?.length === 0}
            variant='outline'
          >
            <Link to='/record/doctors'>View all</Link>
          </Button>
        )}
      </div>

      <div className='flex w-full flex-col gap-5 md:flex-row md:flex-wrap md:gap-6'>
        {data?.map(doc => (
          <Card
            className='w-full border-none p-4 odd:bg-emerald-600/5 even:bg-yellow-600/5 md:w-75 xl:w-full'
            key={doc.id}
          >
            <div className='flex gap-4'>
              <ProfileImage
                bgColor={doc?.colorCode ?? undefined}
                className='min-h-14 min-w-14 md:min-h-16 md:min-w-16'
                name={doc?.name}
                textClassName='text-2xl font-semibold text-black'
                url={doc?.img ?? undefined}
              />
              <div>
                <h2 className='font-semibold text-lg md:text-xl'>{doc?.name}</h2>
                <p className='text-base text-gray-600 capitalize'>{doc?.specialization}</p>
                <p className='flex items-center text-sm'>
                  <span className='hidden lg:flex'>Available Time:</span>
                  {availableDays({ data: doc?.workingDays || [] })}
                </p>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

// Server component wrapper for data fetching
export async function AvailableDoctorsServer() {
  const { getAllDoctors } = await import('#/server/doctor');
  // Pass the required options object
  const result = await getAllDoctors({ data: { page: 1, limit: 10 } });

  // Extract the data array from the response
  const doctors = result.success ? result.data : [];

  return <AvailableDoctors data={doctors} />;
}
