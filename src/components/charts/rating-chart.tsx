'use client';

import { useQuery } from '@tanstack/react-query';
import { PieChart } from 'lucide-react';
import { Pie, ResponsiveContainer } from 'recharts';

import { Skeleton } from '@/components/ui/skeleton';

interface RatingChartProps {
  totalRatings?: number;
  averageRating?: number;
  loading?: boolean;
}

const COLORS = ['#2ecc71', '#e74c3c'];

export const RatingChart = ({ totalRatings = 0, averageRating = 0, loading = false }: RatingChartProps) => {
  if (loading) {
    return (
      <div className='relative h-80 rounded-md bg-white p-4'>
        <div className='flex items-center justify-between'>
          <Skeleton className='h-6 w-24' />
        </div>
        <div className='mt-4 h-[90%]'>
          <Skeleton className='h-full w-full rounded-full' />
        </div>
      </div>
    );
  }

  const negative = Math.max(0, 5 - averageRating);
  const positive = Math.min(5, averageRating);

  const data = [
    { name: 'Positive', value: positive, fill: COLORS[0] },
    { name: 'Negative', value: negative, fill: COLORS[1] }
  ];

  const getRatingLabel = (rating: number) => {
    if (rating >= 4.5) return 'Excellent';
    if (rating >= 3.5) return 'Good';
    if (rating >= 2.5) return 'Average';
    if (rating >= 1.5) return 'Poor';
    return 'Very Poor';
  };

  return (
    <div className='relative h-80 rounded-md bg-white p-4'>
      <div className='flex items-center justify-between'>
        <h1 className='font-semibold text-xl'>Ratings</h1>
        {totalRatings > 0 && <span className='text-gray-500 text-sm'>{getRatingLabel(averageRating)}</span>}
      </div>

      <ResponsiveContainer
        height='100%'
        width='100%'
      >
        <PieChart>
          <Pie
            cx='50%'
            cy='50%'
            data={data}
            dataKey='value'
            endAngle={0}
            fill='#8884d8'
            innerRadius={70}
            startAngle={180}
          />
        </PieChart>
      </ResponsiveContainer>

      <div className='absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transform text-center'>
        <h1 className='font-bold text-3xl'>{averageRating?.toFixed(1)}</h1>
        <p className='text-gray-500 text-xs'>out of 5</p>
      </div>

      <h2 className='absolute right-0 bottom-16 left-0 m-auto text-center font-medium'>
        Rated by {totalRatings} {totalRatings === 1 ? 'patient' : 'patients'}
      </h2>
    </div>
  );
};

// Hook for fetching rating data
export function useRatingStats(id: string) {
  return useQuery({
    queryKey: ['rating-stats', id],
    queryFn: async () => {
      const { getRatingStats } = await import('@/server/admin');
      return getRatingStats();
    },
    enabled: !!id
  });
}
