'use client';

import { useQuery } from '@tanstack/react-query';

import { Skeleton } from '@/components/ui/skeleton';

import { BloodPressureChart } from './blood-pressure-chart';
import { HeartRateChart } from './heart-rate-chart';

interface ChartContainerProps {
  id: string;
}

export const ChartContainer = ({ id }: ChartContainerProps) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['vital-signs-charts', id],
    queryFn: async () => {
      const { getVitalSignData } = await import('@/server/medical');
      return getVitalSignData({ data: { id } });
    },
    enabled: !!id
  });

  if (isLoading) {
    return (
      <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
        <Skeleton className='h-125 w-full' />
        <Skeleton className='h-125 w-full' />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className='col-span-2 rounded-lg bg-red-50 p-4 text-center text-red-600'>Failed to load chart data</div>
    );
  }

  return (
    <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
      <BloodPressureChart
        average={data.average}
        data={data.data}
        patientId={id}
      />
      <HeartRateChart
        average={data.averageHeartRate}
        data={data.heartRateData}
        patientId={id}
      />
    </div>
  );
};
