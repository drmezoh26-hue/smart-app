'use client';

import { usePowerSync } from '@powersync/react';
import { useRouter } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';

import { updateAppointmentStatus } from '#/server/appointment';

import type { AppointmentStatus } from '../generated/prisma/enums';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';

interface ActionProps {
  id: string;
  status: AppointmentStatus;
  onSuccess?: (data: unknown) => void;
}

export const AppointmentAction = ({ id, status, onSuccess }: ActionProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [selected, setSelected] = useState<AppointmentStatus | null>(null);
  const [reason, setReason] = useState('');
  const router = useRouter();
  const powerSync = usePowerSync();

  const handleAction = async () => {
    if (!selected) return;

    try {
      setIsLoading(true);
      const newReason = reason || `Appointment has been ${selected.toLowerCase()} on ${new Date()}`;

      const resp = await updateAppointmentStatus({
        data: {
          id: id,
          status: selected,
          reason: newReason
        }
      });

      if (resp.success) {
        toast.success(resp.message || `Appointment ${selected.toLowerCase()} successfully`);

        // Sync to PowerSync if available
        if (powerSync) {
          try {
            await powerSync.execute(
              `UPDATE appointments
							 SET status = ?, note = ?, updatedAt = ?
							 WHERE id = ?`,
              [selected, newReason, Date.now(), id]
            );
          } catch (syncError) {
            console.error('Failed to sync appointment status:', syncError);
          }
        }

        setSelected(null);
        setReason('');
        router.invalidate();

        if (onSuccess) {
          onSuccess(resp);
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

  const isDisabled = (buttonStatus: AppointmentStatus) => {
    if (isLoading) return true;
    if (status === 'COMPLETED') return true;
    if (buttonStatus === status) return true;
    return false;
  };

  return (
    <div className='space-y-4'>
      <div className='flex flex-wrap items-center gap-3'>
        <Button
          className='bg-yellow-200 text-black hover:bg-yellow-300'
          disabled={isDisabled('PENDING')}
          onClick={() => setSelected('PENDING')}
          variant='outline'
        >
          Pending
        </Button>
        <Button
          className='bg-blue-200 text-black hover:bg-blue-300'
          disabled={isDisabled('SCHEDULED')}
          onClick={() => setSelected('SCHEDULED')}
          variant='outline'
        >
          Schedule
        </Button>
        <Button
          className='bg-emerald-200 text-black hover:bg-emerald-300'
          disabled={isDisabled('COMPLETED')}
          onClick={() => setSelected('COMPLETED')}
          variant='outline'
        >
          Complete
        </Button>
        <Button
          className='bg-red-200 text-black hover:bg-red-300'
          disabled={isDisabled('CANCELLED')}
          onClick={() => setSelected('CANCELLED')}
          variant='outline'
        >
          Cancel
        </Button>
      </div>

      {selected === 'CANCELLED' && (
        <Textarea
          className='mt-4'
          disabled={isLoading}
          onChange={e => setReason(e.target.value)}
          placeholder='Enter cancellation reason...'
          value={reason}
        />
      )}

      {selected && (
        <div className='mt-6 rounded bg-red-100 p-4'>
          <div className='flex items-center justify-between'>
            <p className='font-medium text-sm'>
              Are you sure you want to mark this appointment as {selected.toLowerCase()}?
            </p>
            <div className='flex gap-2'>
              <Button
                disabled={isLoading}
                onClick={() => setSelected(null)}
                size='sm'
                variant='outline'
              >
                No
              </Button>
              <Button
                disabled={isLoading}
                onClick={handleAction}
                size='sm'
              >
                {isLoading ? 'Processing...' : 'Yes'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
