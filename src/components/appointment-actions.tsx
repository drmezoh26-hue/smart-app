'use client';

import { Link } from '@tanstack/react-router';
import { EllipsisVertical, User } from 'lucide-react';

import { useSession } from '#/lib/auth/client';

import { AppointmentActionDialog } from './appointment-action-dialog';
import { Button } from './ui/button';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';

interface ActionsProps {
  userId?: string;
  status: string;
  patientId: string;
  doctorId: string;
  appointmentId: string;
  onActionComplete?: () => void;
}

export const AppointmentActionOptions = ({
  patientId,
  doctorId,
  status,
  appointmentId,
  onActionComplete
}: ActionsProps) => {
  const { data: session } = useSession();
  const currentUserId = session?.user?.id;
  const userRole = session?.user?.role;
  const isAdmin = userRole === 'ADMIN';

  const canApprove = status !== 'SCHEDULED' && status !== 'COMPLETED';
  const canCancel = status === 'PENDING' && (isAdmin || currentUserId === doctorId || currentUserId === patientId);
  const canView = true;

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
        <div className='flex flex-col items-start space-y-3'>
          <span className='text-gray-400 text-xs'>Perform Actions</span>

          {canView && (
            <Button
              asChild
              className='w-full justify-start'
              size='sm'
              variant='ghost'
            >
              <Link
                params={{ id: appointmentId }}
                to='/record/appointments/$id'
              >
                <User size={16} /> View Full Details
              </Link>
            </Button>
          )}

          {canApprove && (
            <AppointmentActionDialog
              disabled={isAdmin || currentUserId === doctorId}
              id={appointmentId}
              onSuccess={onActionComplete}
              type='approve'
            />
          )}

          {canCancel && (
            <AppointmentActionDialog
              disabled={!canCancel}
              id={appointmentId}
              onSuccess={onActionComplete}
              type='cancel'
            />
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
};
