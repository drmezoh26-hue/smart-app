'use client';

import { Link } from '@tanstack/react-router';
import { EllipsisVertical } from 'lucide-react';
import type React from 'react';

import { Button } from './ui/button';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';

export const ActionOptions = ({ children }: { children: React.ReactNode }) => {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          className='flex items-center justify-center rounded-full p-1'
          variant='outline'
        >
          <EllipsisVertical
            className='text-gray-500 text-sm'
            size={16}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent className='w-56 p-3'>
        <span className='mb-4 text-gray-400 text-xs uppercase'>Perform Action</span>
        {children}
      </PopoverContent>
    </Popover>
  );
};

const className =
  'flex items-center justify-center rounded-full bg-blue-600/10 hover:underline text-blue-600 px-1.5 py-1 text-xs md:text-sm disabled:text-gray-400 disabled:hover:no-underline disabled:cursor-not-allowed';

export const ViewAction = ({ href, disabled = false }: { href: string; disabled?: boolean }) => {
  return (
    <Link to={href}>
      <button
        className={className}
        disabled={disabled}
        type='button'
      >
        View
      </button>
    </Link>
  );
};

export const ViewActionButton = ({ onClick }: { onClick?: () => void }) => {
  return (
    <button
      className={className}
      onClick={onClick}
      type='button'
    >
      View
    </button>
  );
};

export const EditAction = ({ href, disabled = false }: { href: string; disabled?: boolean }) => {
  return (
    <Link to={href}>
      <button
        className='flex items-center justify-center rounded-full bg-green-600/10 px-1.5 py-1 text-green-600 text-xs hover:underline disabled:cursor-not-allowed disabled:text-gray-400 disabled:hover:no-underline md:text-sm'
        disabled={disabled}
        type='button'
      >
        Edit
      </button>
    </Link>
  );
};
