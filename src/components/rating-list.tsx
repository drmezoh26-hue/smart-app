'use client';

import { Star } from 'lucide-react';

import { formatDateTime as formatDate } from '@/utils';

import { NoDataFound } from './no-data-found';
import { ProfileImage } from './profile-image';

interface Rating {
  id: number;
  staffId: string;
  rating: number;
  comment?: string;
  created_at: Date | string;
  patient?: {
    lastName: string;
    firstName: string;
    img?: string;
  };
}

interface RatingListProps {
  data: Rating[];
  showPatient?: boolean;
}

export const RatingList = ({ data, showPatient = true }: RatingListProps) => {
  if (!data || data.length === 0) {
    return <NoDataFound note='No ratings available' />;
  }

  const renderStars = (rating: number) => {
    return (
      <div className='flex gap-0.5'>
        {[1, 2, 3, 4, 5].map(star => (
          <Star
            className={`h-4 w-4 ${star <= rating ? 'fill-yellow-400 text-yellow-400' : 'fill-gray-200 text-gray-200'}`}
            key={star}
          />
        ))}
      </div>
    );
  };

  return (
    <div className='space-y-4'>
      {data.map(rating => (
        <div
          className='rounded-lg border border-gray-100 bg-white p-4 shadow-sm'
          key={rating.id}
        >
          <div className='flex items-start justify-between'>
            <div className='flex items-center gap-3'>
              {showPatient && rating.patient && (
                <ProfileImage
                  className='h-10 w-10'
                  name={`${rating.patient.firstName} ${rating.patient.lastName}`}
                  url={rating.patient.img}
                />
              )}
              <div>
                {showPatient && rating.patient && (
                  <p className='font-medium'>
                    {rating.patient.firstName} {rating.patient.lastName}
                  </p>
                )}
                {renderStars(rating.rating)}
              </div>
            </div>
            <span className='text-gray-400 text-xs'>{formatDate(rating.created_at.toString())}</span>
          </div>
          {rating.comment && <p className='mt-2 text-gray-600 text-sm'>{rating.comment}</p>}
        </div>
      ))}
    </div>
  );
};
