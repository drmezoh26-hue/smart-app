'use client';

import { Icons } from './icons';

interface NoDataFoundProps {
  note?: string;
  className?: string;
}

export const NoDataFound = ({ note, className }: NoDataFoundProps) => {
  return (
    <div className={`flex h-full w-full flex-col items-center justify-center py-0 ${className}`}>
      <Icons.magnifyingGlass
        className='text-gray-600'
        size={80}
      />
      <span className='mt-2 font-medium text-gray-500 text-xl'>{note || 'No Record Found'}</span>
    </div>
  );
};
