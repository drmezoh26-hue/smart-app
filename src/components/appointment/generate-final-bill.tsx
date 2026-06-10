'use client';

import { usePowerSync } from '@powersync/react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { CardHeader } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { generateBill } from '@/server/medical';

import type { Payment } from '../../types/interfaces';
import { useAppForm } from '../ui/tanstack-form';

// const PaymentSchema = z
//   .object({
//     id: z.string().optional(),
//     billDate: z.date(),
//     discount: z.union([z.string(), z.number()]).transform(val => Number.parseFloat(val.toString()) || 0),
//     totalAmount: z.union([z.string(), z.number()]).transform(val => Number.parseFloat(val.toString()) || 0)
//   })
//   .transform(data => ({ ...data, billDate: data.billDate }));

// // type PaymentForm = z.infer<typeof PaymentSchema>;

interface GenerateFinalBillProps {
  id?: string | number;
  totalBill: number;
  onSuccess?: () => void;
}

export const GenerateFinalBill = ({ id, totalBill, onSuccess }: GenerateFinalBillProps) => {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const queryClient = useQueryClient();
  const router = useRouter();
  const powerSync = usePowerSync();

  const form = useAppForm({
    defaultValues: {
      id: id,
      billDate: new Date(),
      discount: 0,
      totalAmount: totalBill,
      amountPaid: 0,
      paymentMethod: 'CASH',
      status: 'UNPAID'
    },
    onSubmit: async ({ value }) => {
      try {
        setIsLoading(true);
        const resp = await generateBill({ data: value as unknown as Payment });

        if (resp.success) {
          toast.success('Patient bill generated successfully!');

          // Sync to PowerSync
          if (powerSync && resp.data) {
            await powerSync.execute(
              `INSERT INTO payments (
								id, patientId, appointmentId, billDate, paymentDate,
								discount, totalAmount, amountPaid, paymentMethod, status,
								receiptNumber, createdAt, updatedAt
							) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                resp.data.id,
                resp.data.patientId,
                resp.data.appointmentId,
                new Date(value.billDate).getTime(),
                Date.now(),
                value.discount,
                value.totalAmount,
                0,
                'CASH',
                'UNPAID',
                resp.data.receiptNumber,
                Date.now(),
                Date.now()
              ]
            );
          }

          queryClient.invalidateQueries({ queryKey: ['payments'] });
          queryClient.invalidateQueries({ queryKey: ['appointment', id] });
          router.invalidate();
          form.reset();
          setOpen(false);
          onSuccess?.();
        } else {
          toast.error(resp.message || 'Failed to generate bill');
        }
      } catch (_error) {
        toast.error('Something went wrong. Please try again.');
      } finally {
        setIsLoading(false);
      }
    }
  });

  return (
    <Dialog
      onOpenChange={setOpen}
      open={open}
    >
      <DialogTrigger asChild>
        <Button
          className='font-normal text-sm'
          size='sm'
          variant='outline'
        >
          <Plus className='mr-1 h-4 w-4 text-gray-400' />
          Generate Final Bill
        </Button>
      </DialogTrigger>
      <DialogContent>
        <CardHeader className='px-0'>
          <DialogTitle>Patient Medical Bill</DialogTitle>
        </CardHeader>

        <form
          className='space-y-6'
          onSubmit={e => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
        >
          <div className='flex items-center gap-2'>
            <div>
              <span>Total Bill</span>
              <p className='font-semibold text-3xl'>${totalBill?.toFixed(2)}</p>
            </div>
          </div>

          <form.Field name='discount'>
            {field => (
              <div>
                <Label htmlFor={field.name}>Discount (%)</Label>
                <Input
                  disabled={isLoading}
                  id={field.name}
                  onChange={e => field.handleChange(Number.parseFloat(e.target.value) || 0)}
                  placeholder='eg.: 5'
                  step='0.01'
                  type='number'
                  value={field.state.value}
                />
              </div>
            )}
          </form.Field>

          <form.Field name='billDate'>
            {field => (
              <div>
                <Label htmlFor={field.name}>Bill Date</Label>
                <Input
                  disabled={isLoading}
                  id={field.name}
                  onChange={e => field.handleChange(new Date(e.target.value))}
                  type='date'
                  value={field.state.value instanceof Date ? field.state.value.toISOString().split('T')[0] : ''}
                />
              </div>
            )}
          </form.Field>

          <form.Subscribe>
            {({ canSubmit, isSubmitting }) => (
              <Button
                className='w-full'
                disabled={!canSubmit || isLoading || isSubmitting}
                type='submit'
              >
                {isLoading ? 'Generating...' : 'Generate Bill'}
              </Button>
            )}
          </form.Subscribe>
        </form>
      </DialogContent>
    </Dialog>
  );
};
