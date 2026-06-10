'use client';

import { usePowerSync } from '@powersync/react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { addVitalSigns } from '@/server/appointment';

import { useAppForm } from '../ui/tanstack-form';

// const VitalSignsSchema = z.object({
//   patientId: z.string(),
//   medicalId: z.string().optional(),
//   bodyTemperature: z.number().optional(),
//   heartRate: z.number().optional(),
//   systolic: z.number().optional(),
//   diastolic: z.number().optional(),
//   respiratoryRate: z.number().optional(),
//   oxygenSaturation: z.number().optional(),
//   weight: z.number().optional(),
//   height: z.number().optional(),
//   takenAt: z.date().optional()
// });

type VitalSignsFormValues = {
  patientId: string;
  medicalId: string;
  bodyTemperature: number | undefined;
  takenAt: Date;
  heartRate: number | undefined;
  systolic: number | undefined;
  diastolic: number | undefined;
  respiratoryRate: number | undefined;
  oxygenSaturation: number | undefined;
  weight: number | undefined;
  height: number | undefined;
};

interface AddVitalSignsProps {
  patientId: string;
  doctorId: string;
  appointmentId: string;
  medicalId?: string;
  onSuccess?: () => void;
}

export const AddVitalSigns = ({ patientId, doctorId, appointmentId, medicalId, onSuccess }: AddVitalSignsProps) => {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const queryClient = useQueryClient();
  const router = useRouter();
  const powerSync = usePowerSync();

  const form = useAppForm({
    defaultValues: {
      patientId: patientId,
      medicalId: medicalId ?? '',
      bodyTemperature: undefined,
      takenAt: new Date(),
      heartRate: undefined,
      systolic: undefined,
      diastolic: undefined,
      respiratoryRate: undefined,
      oxygenSaturation: undefined,
      weight: undefined,
      height: undefined
    } as VitalSignsFormValues,

    onSubmit: async ({ value }) => {
      try {
        setIsLoading(true);
        const res = await addVitalSigns({ data: { ...value, appointmentId, doctorId } });

        if (res.success) {
          toast.success(res.message || 'Vital signs added successfully');

          // Sync to PowerSync
          if (powerSync && res.data) {
            await powerSync.execute(
              `INSERT INTO vitalSigns (
								id, patientId, medicalId, takenAt, bodyTemperature,
								heartRate, systolic, diastolic, respiratoryRate,
								oxygenSaturation, weight, height, createdAt, updatedAt
							) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                res.data.id,
                patientId,
                medicalId || null,
                Date.now(),
                value.bodyTemperature || null,
                value.heartRate || null,
                value.systolic || null,
                value.diastolic || null,
                value.respiratoryRate || null,
                value.oxygenSaturation || null,
                value.weight || null,
                value.height || null,
                Date.now(),
                Date.now()
              ]
            );
          }

          queryClient.invalidateQueries({ queryKey: ['vital-signs', patientId] });
          queryClient.invalidateQueries({ queryKey: ['appointment', appointmentId] });
          router.invalidate();
          form.reset();
          setOpen(false);
          onSuccess?.();
        } else {
          toast.error(res.message || 'Failed to add vital signs');
        }
      } catch (_error) {
        toast.error('Failed to add vital signs');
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
          <Plus className='mr-1 h-4 w-4' />
          Add Vital Signs
        </Button>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add Vital Signs</DialogTitle>
          <DialogDescription>Add vital signs for the patient</DialogDescription>
        </DialogHeader>

        <form
          className='space-y-6'
          onSubmit={e => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
        >
          <div className='grid grid-cols-2 gap-4'>
            <form.Field name='bodyTemperature'>
              {field => (
                <div>
                  <Label htmlFor={field.name}>Body Temperature (°C)</Label>
                  <Input
                    id={field.name}
                    onChange={e => field.handleChange(e.target.value ? Number.parseFloat(e.target.value) : undefined)}
                    placeholder='eg: 37.5'
                    step='0.1'
                    type='number'
                    value={field.state.value || ''}
                  />
                </div>
              )}
            </form.Field>

            <form.Field name='heartRate'>
              {field => (
                <div>
                  <Label htmlFor={field.name}>Heart Rate (BPM)</Label>
                  <Input
                    id={field.name}
                    onChange={e => field.handleChange(e.target.value ? Number.parseInt(e.target.value, 10) : undefined)}
                    placeholder='eg: 72'
                    type='number'
                    value={field.state.value || ''}
                  />
                </div>
              )}
            </form.Field>
          </div>

          <div className='grid grid-cols-2 gap-4'>
            <form.Field name='systolic'>
              {field => (
                <div>
                  <Label htmlFor={field.name}>Systolic BP</Label>
                  <Input
                    id={field.name}
                    onChange={e => field.handleChange(e.target.value ? Number.parseInt(e.target.value, 10) : undefined)}
                    placeholder='eg: 120'
                    type='number'
                    value={field.state.value || ''}
                  />
                </div>
              )}
            </form.Field>

            <form.Field name='diastolic'>
              {field => (
                <div>
                  <Label htmlFor={field.name}>Diastolic BP</Label>
                  <Input
                    id={field.name}
                    onChange={e => field.handleChange(e.target.value ? Number.parseInt(e.target.value, 10) : undefined)}
                    placeholder='eg: 80'
                    type='number'
                    value={field.state.value || ''}
                  />
                </div>
              )}
            </form.Field>
          </div>

          <div className='grid grid-cols-2 gap-4'>
            <form.Field name='weight'>
              {field => (
                <div>
                  <Label htmlFor={field.name}>Weight (kg)</Label>
                  <Input
                    id={field.name}
                    onChange={e => field.handleChange(e.target.value ? Number.parseFloat(e.target.value) : undefined)}
                    placeholder='eg: 70'
                    step='0.1'
                    type='number'
                    value={field.state.value || ''}
                  />
                </div>
              )}
            </form.Field>

            <form.Field name='height'>
              {field => (
                <div>
                  <Label htmlFor={field.name}>Height (cm)</Label>
                  <Input
                    id={field.name}
                    onChange={e => field.handleChange(e.target.value ? Number.parseFloat(e.target.value) : undefined)}
                    placeholder='eg: 175'
                    step='0.1'
                    type='number'
                    value={field.state.value || ''}
                  />
                </div>
              )}
            </form.Field>
          </div>

          <div className='grid grid-cols-2 gap-4'>
            <form.Field name='respiratoryRate'>
              {field => (
                <div>
                  <Label htmlFor={field.name}>Respiratory Rate</Label>
                  <Input
                    id={field.name}
                    onChange={e => field.handleChange(e.target.value ? Number.parseInt(e.target.value, 10) : undefined)}
                    placeholder='Optional'
                    type='number'
                    value={field.state.value || ''}
                  />
                </div>
              )}
            </form.Field>

            <form.Field name='oxygenSaturation'>
              {field => (
                <div>
                  <Label htmlFor={field.name}>Oxygen Saturation (%)</Label>
                  <Input
                    id={field.name}
                    onChange={e => field.handleChange(e.target.value ? Number.parseInt(e.target.value, 10) : undefined)}
                    placeholder='Optional'
                    type='number'
                    value={field.state.value || ''}
                  />
                </div>
              )}
            </form.Field>
          </div>

          <form.Subscribe>
            {({ canSubmit, isSubmitting }) => (
              <Button
                className='w-full'
                disabled={!canSubmit || isLoading || isSubmitting}
                type='submit'
              >
                {isLoading ? 'Submitting...' : 'Submit'}
              </Button>
            )}
          </form.Subscribe>
        </form>
      </DialogContent>
    </Dialog>
  );
};
