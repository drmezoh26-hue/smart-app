'use client';

import { useNavigate, useSearch } from '@tanstack/react-router';
import { useCallback } from 'react';

import { Button } from './ui/button';

interface PaginationProps {
  totalRecords: number;
  currentPage: number;
  totalPages: number;
  limit: number;
  onPageChange?: (page: number) => void;
}

export const Pagination = ({ totalPages, currentPage, totalRecords, limit, onPageChange }: PaginationProps) => {
  const navigate = useNavigate();
  const search = useSearch({ from: '__root__' });

  const handlePageChange = useCallback(
    (page: number) => {
      if (onPageChange) {
        onPageChange(page);
      } else {
        navigate({
          to: '.',
          search: { ...search, p: page },
          replace: true
        });
      }
    },
    [navigate, search, onPageChange]
  );

  const handlePrevious = () => {
    if (currentPage > 1) {
      handlePageChange(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      handlePageChange(currentPage + 1);
    }
  };

  if (totalRecords === 0) return null;

  const startRecord = currentPage * limit - (limit - 1);
  const endRecord = Math.min(currentPage * limit, totalRecords);

  return (
    <div className='mt-5 flex items-center justify-between p-4 text-gray-600'>
      <Button
        className='rounded-md bg-slate-200 px-4 py-2 font-semibold text-sm disabled:cursor-not-allowed disabled:opacity-50'
        disabled={currentPage === 1}
        onClick={handlePrevious}
        size={'sm'}
        variant={'outline'}
      >
        Prev
      </Button>

      <div className='flex items-center gap-2 text-sm'>
        <span className='text-xs lg:text-sm'>
          Showing {startRecord} to {endRecord} of {totalRecords}
        </span>
      </div>

      <Button
        className='rounded-md bg-slate-200 px-4 py-2 font-semibold text-sm disabled:cursor-not-allowed disabled:opacity-50'
        disabled={currentPage === totalPages}
        onClick={handleNext}
        size={'sm'}
        variant={'outline'}
      >
        Next
      </Button>
    </div>
  );
};
