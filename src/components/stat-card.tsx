'use client';

import { Link } from '@tanstack/react-router';
import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/utils';

import { Button } from './ui/button';
import { Card, CardContent, CardFooter, CardHeader } from './ui/card';

interface StatCardProps {
  title: string;
  icon: LucideIcon;
  note: string;
  value: number;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
  iconClassName?: string;
  link?: string;
  onClick?: () => void;
  loading?: boolean;
}

const CardIcon = ({ icon: Icon, className }: { icon: LucideIcon; className?: string }) => {
  return <Icon className={cn('h-5 w-5', className)} />;
};

export const StatCard = ({
  title,
  icon,
  note,
  value,
  trend,
  className,
  iconClassName,
  link,
  onClick,
  loading = false
}: StatCardProps) => {
  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return `${(num / 1000000).toFixed(1)}M`;
    }
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K`;
    }
    return num.toString();
  };

  const formatTrendValue = (num: number): string => {
    return num > 0 ? `+${num}%` : `${num}%`;
  };

  if (loading) {
    return (
      <Card className={cn('w-full md:w-[330px] 2xl:w-[250px]', className)}>
        <CardHeader className='flex flex-row items-center justify-between py-3 capitalize'>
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
  }

  return (
    <Card
      className={cn('group w-full transition-all duration-200 hover:shadow-lg md:w-[330px] 2xl:w-[250px]', className)}
    >
      <CardHeader className='flex flex-row items-center justify-between py-3 capitalize'>
        <h3 className='font-medium text-gray-600 text-sm'>{title}</h3>
        {link && (
          <Button
            asChild
            className='h-0 bg-transparent p-2 font-normal text-xs hover:underline'
            size='sm'
            variant='outline'
          >
            <Link to={link}>See details</Link>
          </Button>
        )}
        {onClick && (
          <Button
            className='h-0 bg-transparent p-2 font-normal text-xs hover:underline'
            onClick={onClick}
            size='sm'
            variant='outline'
          >
            See details
          </Button>
        )}
      </CardHeader>

      <CardContent>
        <div className='flex items-center gap-4'>
          <div
            className={cn(
              'flex h-10 w-10 items-center justify-center rounded-full bg-violet-50/15 text-violet-600 transition-colors duration-200 group-hover:bg-violet-100',
              iconClassName
            )}
          >
            <CardIcon
              className='text-violet-600'
              icon={icon}
            />
          </div>

          <div className='flex flex-col'>
            <h2 className='font-semibold text-2xl 2xl:text-3xl'>{formatNumber(value)}</h2>
            {trend && (
              <div className='flex items-center gap-1 text-xs'>
                <span className={cn('font-medium', trend.isPositive ? 'text-green-600' : 'text-red-600')}>
                  {formatTrendValue(trend.value)}
                </span>
                <span className='text-gray-500'>from last month</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>

      <CardFooter className='pb-3'>
        <p className='text-gray-500 text-sm'>{note}</p>
      </CardFooter>
    </Card>
  );
};
