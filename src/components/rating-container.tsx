'use client';

import { useQuery } from '@tanstack/react-query';

import { getRatingById } from '../server/admin';
import type { Rating } from '../types/interfaces';
import { RatingChart } from './charts/rating-chart';
import { NoDataFound } from './no-data-found';
import { RatingList } from './rating-list';
import { Skeleton } from './ui/skeleton';

interface RatingContainerProps {
  id: string;
}

export const RatingContainer = ({ id }: RatingContainerProps) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['ratings', id],
    queryFn: () => getRatingById({ data: { id } }),
    enabled: !!id
  });

  if (isLoading) {
    return (
      <div className='space-y-4'>
        <Skeleton className='h-40 w-full' />
        <div className='space-y-3'>
          {[1, 2, 3].map(i => (
            <Skeleton
              className='h-24 w-full'
              key={i}
            />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data || !data.success) {
    return (
      <div className='text-center text-gray-500'>
        <p>{data && !data.success ? data.error : 'No rating data available.'}</p>
      </div>
    );
  }

  const ratings = Array.isArray(data.data) ? data.data : [];
  const totalRatings = ratings.length;
  const averageRating =
    totalRatings > 0 ? ratings.reduce((acc: number, curr: Rating) => acc + curr.rating, 0) / totalRatings : 0;

  if (ratings.length === 0) {
    return <NoDataFound note='No ratings available' />;
  }

  return (
    <div className='space-y-4'>
      <RatingChart
        averageRating={Number(averageRating)}
        totalRatings={totalRatings}
      />
      <RatingList data={ratings} />
    </div>
  );
};
