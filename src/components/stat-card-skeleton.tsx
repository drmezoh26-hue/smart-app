'use client';

import { Card, CardContent, CardFooter, CardHeader } from './ui/card';

export const StatCardSkeleton = () => {
  return (
    <Card className='w-full md:w-[330px] 2xl:w-[250px]'>
      <CardHeader className='flex flex-row items-center justify-between py-3'>
        <div className='h-4 w-20 animate-pulse rounded bg-gray-200' />
        <div className='h-6 w-16 animate-pulse rounded bg-gray-200' />
      </CardHeader>
      <CardContent>
        <div className='flex items-center gap-4'>
          <div className='h-10 w-10 animate-pulse rounded-full bg-gray-200' />
          <div className='h-8 w-24 animate-pulse rounded bg-gray-200' />
        </div>
      </CardContent>
      <CardFooter className='pb-3'>
        <div className='h-4 w-32 animate-pulse rounded bg-gray-200' />
      </CardFooter>
    </Card>
  );
};
