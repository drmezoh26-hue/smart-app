'use client';

import { usePowerSync } from '@powersync/react';
import { useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { addNewService as createService } from '@/server/admin';

interface AddServiceProps {
  onSuccess?: () => void;
}

export const AddService = ({ onSuccess }: AddServiceProps) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const queryClient = useQueryClient();
  const powerSync = usePowerSync();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const data = {
      serviceName: formData.get('serviceName') as string,
      description: formData.get('description') as string,
      price: Number.parseFloat(formData.get('price') as string)
    };

    try {
      const result = await createService({ data });

      if (result.success) {
        toast.success('Service added successfully');

        // Sync to PowerSync
        if (powerSync && result.data) {
          await powerSync.execute(
            `INSERT INTO services (id, serviceName, description, price, createdAt, updatedAt)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
              result.data.id,
              result.data.serviceName,
              result.data.description,
              result.data.price,
              Date.now(),
              Date.now()
            ]
          );
        }

        queryClient.invalidateQueries({ queryKey: ['services'] });
        setOpen(false);
        onSuccess?.();
      } else {
        toast.error(result.message || 'Failed to add service');
      }
    } catch (error) {
      console.error('Error adding service:', error);
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      onOpenChange={setOpen}
      open={open}
    >
      <DialogTrigger asChild>
        <Button className='gap-2'>
          <Plus className='h-4 w-4' />
          Add Service
        </Button>
      </DialogTrigger>
      <DialogContent className='sm:max-w-106.25'>
        <DialogHeader>
          <DialogTitle>Add New Service</DialogTitle>
          <DialogDescription>Add a new medical service to the system.</DialogDescription>
        </DialogHeader>
        <form
          className='space-y-4'
          onSubmit={handleSubmit}
        >
          <div>
            <Label htmlFor='serviceName'>Service Name *</Label>
            <Input
              id='serviceName'
              name='serviceName'
              placeholder='e.g., General Consultation'
              required
            />
          </div>
          <div>
            <Label htmlFor='price'>Price ($) *</Label>
            <Input
              id='price'
              name='price'
              placeholder='0.00'
              required
              step='0.01'
              type='number'
            />
          </div>
          <div>
            <Label htmlFor='description'>Description</Label>
            <Textarea
              id='description'
              name='description'
              placeholder='Service description...'
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button
              onClick={() => setOpen(false)}
              type='button'
              variant='outline'
            >
              Cancel
            </Button>
            <Button
              disabled={loading}
              type='submit'
            >
              {loading ? 'Adding...' : 'Add Service'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
