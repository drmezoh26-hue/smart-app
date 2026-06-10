'use client';

import { Link, useSearch } from '@tanstack/react-router';

import { cn } from '@/lib/utils';

import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';

interface QuickLink {
  label: string;
  value: string;
  icon?: React.ReactNode;
  color: string;
}

const quickLinks: QuickLink[] = [
  {
    label: 'Services',
    value: 'services',
    color: 'gray'
  },
  {
    label: 'Payment Methods',
    value: 'appointment',
    color: 'violet'
  },
  {
    label: 'Medical History',
    value: 'medical-history',
    color: 'rose'
  },
  {
    label: 'User Management',
    value: 'users',
    color: 'blue'
  },
  {
    label: 'System Settings',
    value: 'system',
    color: 'emerald'
  }
];

const colorClasses = {
  gray: 'bg-gray-100 text-gray-600 hover:bg-gray-200',
  violet: 'bg-violet-100 text-violet-600 hover:bg-violet-200',
  rose: 'bg-rose-100 text-rose-600 hover:bg-rose-200',
  blue: 'bg-blue-100 text-blue-600 hover:bg-blue-200',
  emerald: 'bg-emerald-100 text-emerald-600 hover:bg-emerald-200'
};

export const SettingsQuickLinks = () => {
  const search = useSearch({ from: '__root__' }) as { cat?: string };
  const currentCategory = search?.cat || 'services';

  return (
    <Card className='w-full rounded-xl bg-white shadow-none'>
      <CardHeader>
        <CardTitle className='text-gray-500 text-lg'>Quick Links</CardTitle>
      </CardHeader>

      <CardContent className='flex flex-wrap gap-4 font-normal text-sm'>
        {quickLinks.map(link => (
          <Link
            activeProps={{
              className: cn(colorClasses[link.color as keyof typeof colorClasses], 'ring-2')
            }}
            className={cn(
              'rounded-lg px-4 py-2 transition-all duration-200',
              colorClasses[link.color as keyof typeof colorClasses],
              currentCategory === link.value && 'ring-2 ring-offset-2 ring-offset-white'
            )}
            key={link.value}
            search={{ cat: link.value }}
            to='/admin/system-settings'
          >
            {link.label}
          </Link>
        ))}
      </CardContent>
    </Card>
  );
};
