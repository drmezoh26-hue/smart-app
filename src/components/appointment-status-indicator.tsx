'use client';

import { cn } from '#/lib/utils';

import type { AppointmentStatus } from '../generated/prisma/enums';

const statusConfig = {
  PENDING: {
    color: 'bg-yellow-600/15 text-yellow-600',
    icon: '⏳',
    label: 'Pending'
  },
  SCHEDULED: {
    color: 'bg-emerald-600/15 text-emerald-600',
    icon: '✓',
    label: 'Scheduled'
  },
  CANCELLED: {
    color: 'bg-red-600/15 text-red-600',
    icon: '✗',
    label: 'Cancelled'
  },
  COMPLETED: {
    color: 'bg-blue-600/15 text-blue-600',
    icon: '✔',
    label: 'Completed'
  }
};

interface AppointmentStatusIndicatorProps {
  status: AppointmentStatus;
  showIcon?: boolean;
  className?: string;
}

export const AppointmentStatusIndicator = ({ status, showIcon = true, className }: AppointmentStatusIndicatorProps) => {
  const config = statusConfig[status];

  return (
    <p className={cn('w-fit rounded-full px-2 py-1 text-xs capitalize lg:text-sm', config.color, className)}>
      {showIcon && <span className='mr-1'>{config.icon}</span>}
      {config.label}
    </p>
  );
};

// Badge version for tables
export const AppointmentStatusBadge = ({ status }: { status: AppointmentStatus }) => {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 font-medium text-xs',
        status === 'PENDING' && 'bg-yellow-100 text-yellow-800',
        status === 'SCHEDULED' && 'bg-green-100 text-green-800',
        status === 'CANCELLED' && 'bg-red-100 text-red-800',
        status === 'COMPLETED' && 'bg-blue-100 text-blue-800'
      )}
    >
      {status}
    </span>
  );
};
