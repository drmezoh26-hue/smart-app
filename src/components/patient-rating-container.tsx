'use client';

import { useQuery } from '@tanstack/react-query';

import { useSession } from '@/lib/auth/client';

import { getRatingById } from '../server/admin';
import { NoDataFound } from './no-data-found';
import { RatingList } from './rating-list';
import { Skeleton } from './ui/skeleton';

interface PatientRatingContainerProps {
  id?: string;
}

export const PatientRatingContainer = ({ id }: PatientRatingContainerProps) => {
  const { data: session } = useSession();
  const patientId = id || session?.user?.id;

  const { data, isLoading, error } = useQuery({
    queryKey: ['patient-ratings', patientId],
    queryFn: () => getRatingById({ data: { id: patientId ?? '' } }),
    enabled: !!patientId
  });

  if (isLoading) {
    return (
      <div className='space-y-3'>
        {[1, 2, 3, 4, 5].map(i => (
          <Skeleton
            className='h-24 w-full'
            key={i}
          />
        ))}
      </div>
    );
  }

  const ratings = data?.success && Array.isArray(data.data) ? data.data : [];

  if (error || !data || !data.success || ratings.length === 0) {
    return <NoDataFound note='No ratings found' />;
  }

  return (
    <RatingList
      data={ratings}
      showPatient={false}
    />
  );
};
