'use client';

import { usePowerSync } from '@powersync/react';
import { useRouter } from '@tanstack/react-router';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { deleteDataById } from '#/server/general';

import { syncToPowerSync } from '../lib/powersync/sync';
import { Icons } from './icons';
import { ProfileImage } from './profile-image';
import { SmallCard } from './small-card';
import { Button } from './ui/button';
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from './ui/dialog';

interface ActionDialogProps {
  type: 'doctor' | 'staff' | 'delete';
  id: string;
  data?: {
    img?: string;
    name?: string;
    colorCode?: string;
    role?: string;
    email?: string;
    phone?: string;
    address?: string;
    department?: string;
    licenseNumber?: string;
  };
  deleteType?: 'doctor' | 'staff' | 'patient' | 'payment' | 'bill';
  onSuccess?: () => void; // Callback for after successful delete
}

export const ActionDialog = ({ id, data, type, deleteType, onSuccess }: ActionDialogProps) => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const powerSync = usePowerSync();

  if (type === 'delete') {
    const handleDelete = async () => {
      try {
        setLoading(true);

        if (!deleteType) {
          toast.error('Delete type is not specified');
          setLoading(false);
          return;
        }

        // Call delete API
        const res = await deleteDataById({ data: { id, deleteType } });

        if (res.success) {
          // If PowerSync is available, delete from offline storage too
          if (powerSync) {
            try {
              await syncToPowerSync(`${deleteType}s`, { id }, 'DELETE');
              toast.success('Record deleted and synced offline');
            } catch (syncError) {
              console.error('Failed to sync delete to offline storage:', syncError);
              toast.warning('Record deleted but offline sync failed');
            }
          } else {
            toast.success('Record deleted successfully');
          }

          // Invalidate queries to refresh data
          router.invalidate();

          // Call success callback if provided
          if (onSuccess) {
            onSuccess();
          }
        } else {
          toast.error(res.error || 'Failed to delete record');
        }
      } catch (error) {
        console.error('Delete error:', error);
        toast.error('Something went wrong while deleting');
      } finally {
        setLoading(false);
      }
    };

    return (
      <Dialog>
        <DialogTrigger asChild>
          <Button
            className='flex items-center justify-center rounded-full text-red-500'
            variant={'outline'}
          >
            <Trash2
              className='text-red-500'
              size={16}
            />
            {deleteType === 'patient' && 'Delete'}
          </Button>
        </DialogTrigger>

        <DialogContent>
          <div className='flex flex-col items-center justify-center py-6'>
            <DialogTitle>
              <div className='mb-2 rounded-full bg-red-200 p-4'>
                <Icons.question
                  className='text-red-500'
                  size={50}
                />
              </div>
            </DialogTitle>

            <span className='text-black text-xl'>Delete Confirmation</span>
            <p className='text-sm'>Are you sure you want to delete the selected record?</p>

            <div className='mt-6 flex items-center justify-center gap-x-3'>
              <DialogClose asChild>
                <Button
                  className='px-4 py-2'
                  variant={'outline'}
                >
                  Cancel
                </Button>
              </DialogClose>

              <Button
                className='bg-destructive px-4 py-2 font-medium text-sm text-white hover:bg-destructive hover:text-white'
                disabled={loading}
                onClick={handleDelete}
                variant='outline'
              >
                {loading ? 'Deleting...' : 'Yes. Delete'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (type === 'staff' || type === 'doctor') {
    const isStaff = type === 'staff';
    const title = isStaff ? 'Staff Information' : 'Doctor Information';

    return (
      <Dialog>
        <DialogTrigger asChild>
          <Button
            className='flex items-center justify-center rounded-full text-blue-600 hover:underline'
            variant={'outline'}
          >
            View
          </Button>
        </DialogTrigger>

        <DialogContent className='max-h-[90%] max-w-[300px] overflow-y-auto p-8 md:max-w-2xl'>
          <DialogTitle className='mb-4 font-semibold text-gray-600 text-lg'>{title}</DialogTitle>

          <div className='flex justify-between'>
            <div className='flex items-center gap-3'>
              <ProfileImage
                bgColor={data?.colorCode ?? '0000'}
                className='xl:size-20'
                name={data?.name ?? ''}
                textClassName='xl:text-2xl'
                url={data?.img ?? ''}
              />

              <div className='flex flex-col'>
                <p className='font-semibold text-xl'>{data?.name}</p>
                {isStaff && (
                  <span className='text-gray-600 text-sm capitalize md:text-base'>{data?.role?.toLowerCase()}</span>
                )}
                {!isStaff && data?.role && (
                  <span className='text-gray-600 text-sm capitalize md:text-base'>{data?.role}</span>
                )}
                <span className='text-blue-500 text-sm'>Full-Time</span>
              </div>
            </div>
          </div>

          <div className='mt-10 space-y-6'>
            <div className='flex flex-col gap-y-4 md:flex-row md:flex-wrap md:items-center md:gap-x-0 xl:justify-between'>
              <SmallCard
                label='Email Address'
                value={data?.email ?? 'N/A'}
              />
              <SmallCard
                label='Phone Number'
                value={data?.phone ?? 'N/A'}
              />
            </div>

            <div>
              <SmallCard
                label='Address'
                value={data?.address || 'N/A'}
              />
            </div>

            <div className='flex flex-col gap-y-4 md:flex-row md:flex-wrap md:items-center md:gap-x-0 xl:justify-between'>
              {isStaff && (
                <SmallCard
                  label='Role'
                  value={data?.role ?? 'N/A'}
                />
              )}
              <SmallCard
                label='Department'
                value={data?.department || 'N/A'}
              />
              {!isStaff && (
                <SmallCard
                  label='License Number'
                  value={data?.licenseNumber || 'N/A'}
                />
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return null;
};
