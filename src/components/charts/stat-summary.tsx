'use client';

import { Link } from '@tanstack/react-router';
import { Users } from 'lucide-react';
import { RadialBar, RadialBarChart, ResponsiveContainer } from 'recharts';

import { Button } from '@/components/ui/button';

interface StatSummaryData {
  PENDING?: number;
  SCHEDULED?: number;
  COMPLETED?: number;
  CANCELLED?: number;
}

interface StatSummaryProps {
  data: StatSummaryData;
  total: number;
  loading?: boolean;
  title?: string;
  viewAllLink?: string;
}

export const emptyAppointmentCounts: Record<string, number> = {
  PENDING: 0,
  SCHEDULED: 0,
  COMPLETED: 0,
  CANCELLED: 0
};

export const StatSummary = ({
  data,
  total,
  loading = false,
  title = 'Summary',
  viewAllLink = '/record/appointments'
}: StatSummaryProps) => {
  if (loading) {
    return (
      <div className='h-full w-full rounded-xl bg-white p-4'>
        <div className='flex items-center justify-between'>
          <div className='h-6 w-20 animate-pulse rounded bg-gray-200' />
          <div className='h-8 w-16 animate-pulse rounded bg-gray-200' />
        </div>
        <div className='relative mt-4 h-[75%] w-full'>
          <div className='h-full w-full animate-pulse rounded-full bg-gray-200' />
        </div>
      </div>
    );
  }

  const formatNumber = (num: number) => new Intl.NumberFormat().format(num);

  const appointmentCount = (data?.PENDING ?? 0) + (data?.SCHEDULED ?? 0);
  const consultationCount = data?.COMPLETED ?? 0;
  const totalCount = appointmentCount + consultationCount;
  const appointmentPercentage = totalCount > 0 ? (appointmentCount / totalCount) * 100 : 0;
  const consultationPercentage = totalCount > 0 ? (consultationCount / totalCount) * 100 : 0;

  const dataInfo = [
    { name: 'Total', count: total || 0, fill: 'white' },
    { name: 'Appointments', count: appointmentCount, fill: '#000000' },
    { name: 'Consultation', count: consultationCount, fill: '#2563eb' }
  ];

  return (
    <div className='h-full w-full rounded-xl bg-white p-4'>
      <div className='flex items-center justify-between'>
        <h1 className='font-semibold text-lg'>{title}</h1>

        <Button
          asChild
          className='font-normal text-xs'
          size='sm'
          variant='outline'
        >
          <Link to={viewAllLink}>See details</Link>
        </Button>
      </div>

      <div className='relative h-[75%] w-full'>
        <ResponsiveContainer>
          <RadialBarChart
            barSize={32}
            cx='50%'
            cy='50%'
            data={dataInfo}
            innerRadius='40%'
            outerRadius='100%'
          >
            <RadialBar
              background
              dataKey='count'
            />
          </RadialBarChart>
        </ResponsiveContainer>

        <Users
          className='absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-gray-400'
          size={30}
        />
      </div>

      <div className='flex justify-center gap-16'>
        <div className='flex flex-col gap-1'>
          <div className='flex items-center gap-2'>
            <div className='h-5 w-5 rounded-xl bg-[#000000]' />
            <h1 className='font-bold'>{formatNumber(appointmentCount)}</h1>
          </div>
          <h2 className='text-gray-400 text-xs'>Appointments ({appointmentPercentage.toFixed(0)}%)</h2>
        </div>

        <div className='flex flex-col gap-1'>
          <div className='flex items-center gap-2'>
            <div className='h-5 w-5 rounded-xl bg-[#2563eb]' />
            <h1 className='font-bold'>{formatNumber(consultationCount)}</h1>
          </div>
          <h2 className='text-gray-400 text-xs'>Consultation ({consultationPercentage.toFixed(0)}%)</h2>
        </div>
      </div>
    </div>
  );
};
