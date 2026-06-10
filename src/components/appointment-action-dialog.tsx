'use client';

import { usePowerSync } from '@powersync/react';
import { useRouter } from '@tanstack/react-router';
import { Ban, Check } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { cn } from '#/lib/utils';

import { updateAppointmentStatus } from '../server/appointment';
import { Icons } from './icons';
import { Button } from './ui/button';
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from './ui/dialog';
import { Textarea } from './ui/textarea';

interface ActionsProps {
  type: 'approve' | 'cancel';
  id: string;
  disabled: boolean;
  onSuccess?: () => void;
}

export const AppointmentActionDialog = ({ type, id, disabled, onSuccess }: ActionsProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [reason, setReason] = useState('');
  const router = useRouter();
  const powerSync = usePowerSync();

  const handleAction = async () => {
    if (type === 'cancel' && !reason) {
      toast.error('Please provide a reason for cancellation.');
      return;
    }

    try {
      setIsLoading(true);
      const newReason =
        reason || `Appointment has been ${type === 'approve' ? 'scheduled' : 'cancelled'} on ${new Date()}`;

      const newStatus = type === 'approve' ? 'SCHEDULED' : 'CANCELLED';

      // Call server action
      const resp = await updateAppointmentStatus({
        data: {
          id: id,
          status: newStatus,
          reason: newReason
        }
      });

      if (resp.success) {
        toast.success(resp.message || `Appointment ${type === 'approve' ? 'approved' : 'cancelled'} successfully`);

        // Sync to PowerSync if available
        if (powerSync && resp.data) {
          try {
            await powerSync.execute(
              `UPDATE appointments
							 SET status = ?, note = ?, updatedAt = ?
							 WHERE id = ?`,
              [newStatus, newReason, Date.now(), id]
            );
          } catch (syncError) {
            console.error('Failed to sync appointment status:', syncError);
          }
        }

        setReason('');
        // Invalidate router data
        router.invalidate();

        // Call success callback
        if (onSuccess) {
          onSuccess();
        }
      } else {
        toast.error(resp.message || 'Failed to update appointment');
      }
    } catch (_error) {
      console.error('Appointment action error:', _error);
      toast.error('Something went wrong. Try again later.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        {type === 'approve' ? (
          <Button
            className='w-full justify-start'
            disabled={!disabled}
            size='sm'
            variant='ghost'
          >
            <Check size={16} /> Approve
          </Button>
        ) : (
          <Button
            className='flex w-full cursor-pointer items-center justify-start gap-2 rounded-full text-red-500 disabled:cursor-not-allowed'
            disabled={!disabled}
            size='sm'
            variant='outline'
          >
            <Ban size={16} /> Cancel
          </Button>
        )}
      </DialogTrigger>

      <DialogContent>
        <div className='flex flex-col items-center justify-center py-6'>
          <DialogTitle>
            {type === 'approve' ? (
              <div className='mb-2 rounded-full bg-emerald-200 p-4'>
                <Icons.confirmed
                  className='text-emerald-500'
                  size={50}
                />
              </div>
            ) : (
              <div className='mb-2 rounded-full bg-red-200 p-4'>
                <Icons.cancel
                  className='text-red-500'
                  size={50}
                />
              </div>
            )}
          </DialogTitle>

          <span className='text-black text-xl'>
            Appointment
            {type === 'approve' ? ' Confirmation' : ' Cancellation'}
          </span>
          <p className='text-center text-gray-500 text-sm'>
            {type === 'approve'
              ? "You're about to confirm this appointment. Yes to approve or No to cancel."
              : 'Are you sure you want to cancel this appointment?'}
          </p>

          {type === 'cancel' && (
            <Textarea
              className='mt-4'
              disabled={isLoading}
              onChange={e => setReason(e.target.value)}
              placeholder='Cancellation reason....'
              value={reason}
            />
          )}

          <div className='mt-6 flex items-center justify-center gap-x-4'>
            <Button
              className={cn(
                'px-4 py-2 font-medium text-sm text-white hover:text-white hover:underline',
                type === 'approve' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-destructive hover:bg-destructive'
              )}
              disabled={isLoading}
              onClick={() => handleAction()}
              variant='outline'
            >
              {isLoading ? 'Processing...' : `Yes, ${type === 'approve' ? 'Approve' : 'Delete'}`}
            </Button>
            <DialogClose asChild>
              <Button
                className='px-4 py-2 text-gray-500 text-sm underline'
                variant='outline'
              >
                No
              </Button>
            </DialogClose>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
