'use client';

import { usePowerSync } from '@powersync/react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { CardDescription, CardHeader } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { addDiagnosis } from '@/server/medical';

import { useAppForm } from '../ui/tanstack-form';

// const DiagnosisSchema = z.object({
//   patientId: z.string(),
//   medicalId: z.string(),
//   doctorId: z.string(),
//   symptoms: z.string().min(1, 'Symptoms are required'),
//   diagnosis: z.string().min(1, 'Diagnosis is required'),
//   notes: z.string().optional(),
//   prescribedMedications: z.string().optional(),
//   followUpPlan: z.string().optional()
// });

// type DiagnosisForm = z.infer<typeof DiagnosisSchema>;

interface AddDiagnosisProps {
  patientId: string;
  doctorId: string;
  appointmentId: string;
  medicalId: string;
  onSuccess?: () => void;
}

export const AddDiagnosis = ({ patientId, doctorId, appointmentId, medicalId, onSuccess }: AddDiagnosisProps) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const queryClient = useQueryClient();
  const router = useRouter();
  const powerSync = usePowerSync();

  const form = useAppForm({
    defaultValues: {
      patientId: patientId,
      medicalId: medicalId,
      doctorId: doctorId,
      symptoms: '',
      diagnosis: '',
      notes: '',
      prescribedMedications: '',
      followUpPlan: ''
    },
    onSubmit: async ({ value }) => {
      try {
        setLoading(true);
        const res = await addDiagnosis({
          data: {
            data: { ...value },
            appointmentId: appointmentId
          }
        });

        if (res.success) {
          toast.success(res.message || 'Diagnosis added successfully');

          // Sync to PowerSync
          if (powerSync && res.data) {
            await powerSync.execute(
              `INSERT INTO diagnosis (
								id, patientId, medicalId, doctorId, diagnosis, symptoms,
								prescribedMedications, notes, followUpPlan, createdAt, updatedAt
							) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                res.data.id,
                patientId,
                medicalId,
                doctorId,
                value.diagnosis,
                value.symptoms,
                value.prescribedMedications || null,
                value.notes || null,
                value.followUpPlan || null,
                Date.now(),
                Date.now()
              ]
            );
          }

          queryClient.invalidateQueries({ queryKey: ['medical-records', patientId] });
          queryClient.invalidateQueries({ queryKey: ['appointment', appointmentId] });
          router.invalidate();
          form.reset();
          setOpen(false);
          onSuccess?.();
        } else {
          toast.error(res.message || 'Failed to add diagnosis');
        }
      } catch (_error) {
        toast.error('Failed to add diagnosis');
      } finally {
        setLoading(false);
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
          className='mt-4 bg-blue-600 text-white hover:bg-blue-700'
          size='lg'
          variant='outline'
        >
          <Plus className='mr-2 h-5 w-5 text-white' />
          Add Diagnosis
        </Button>
      </DialogTrigger>

      <DialogContent className='sm:max-w-[60%] 2xl:max-w-[40%]'>
        <CardHeader className='px-0'>
          <DialogTitle>Add New Diagnosis</DialogTitle>
          <CardDescription>
            Ensure accurate findings are presented and corrected accordingly to ensure that they are correct for your
            application and that they do not result in an error.
          </CardDescription>
        </CardHeader>

        <form
          className='space-y-6'
          onSubmit={e => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
        >
          <form.Field name='symptoms'>
            {field => (
              <div>
                <Label htmlFor={field.name}>Symptoms *</Label>
                <Textarea
                  disabled={loading}
                  id={field.name}
                  onBlur={field.handleBlur}
                  onChange={e => field.handleChange(e.target.value)}
                  placeholder='Enter symptoms here ...'
                  rows={3}
                  value={field.state.value}
                />
                {field.state.meta.errors && (
                  <p className='text-red-500 text-sm'>{field.state.meta.errors.join(', ')}</p>
                )}
              </div>
            )}
          </form.Field>

          <form.Field name='diagnosis'>
            {field => (
              <div>
                <Label htmlFor={field.name}>Diagnosis (Findings) *</Label>
                <Textarea
                  disabled={loading}
                  id={field.name}
                  onBlur={field.handleBlur}
                  onChange={e => field.handleChange(e.target.value)}
                  placeholder='Enter diagnosis here ...'
                  rows={3}
                  value={field.state.value}
                />
                {field.state.meta.errors && (
                  <p className='text-red-500 text-sm'>{field.state.meta.errors.join(', ')}</p>
                )}
              </div>
            )}
          </form.Field>

          <form.Field name='prescribedMedications'>
            {field => (
              <div>
                <Label htmlFor={field.name}>Prescriptions for this patient</Label>
                <Textarea
                  disabled={loading}
                  id={field.name}
                  onChange={e => field.handleChange(e.target.value)}
                  placeholder='Enter prescriptions here ...'
                  rows={2}
                  value={field.state.value}
                />
              </div>
            )}
          </form.Field>

          <div className='grid grid-cols-2 gap-4'>
            <form.Field name='notes'>
              {field => (
                <div>
                  <Label htmlFor={field.name}>Additional Notes</Label>
                  <Textarea
                    disabled={loading}
                    id={field.name}
                    onChange={e => field.handleChange(e.target.value)}
                    placeholder='Optional notes'
                    rows={2}
                    value={field.state.value}
                  />
                </div>
              )}
            </form.Field>

            <form.Field name='followUpPlan'>
              {field => (
                <div>
                  <Label htmlFor={field.name}>Follow Up Plan</Label>
                  <Textarea
                    disabled={loading}
                    id={field.name}
                    onChange={e => field.handleChange(e.target.value)}
                    placeholder='Optional'
                    rows={2}
                    value={field.state.value}
                  />
                </div>
              )}
            </form.Field>
          </div>

          <form.Subscribe>
            {({ canSubmit, isSubmitting }) => (
              <Button
                className='w-full'
                disabled={!canSubmit || loading || isSubmitting}
                type='submit'
              >
                {loading ? 'Submitting...' : 'Submit'}
              </Button>
            )}
          </form.Subscribe>
        </form>
      </DialogContent>
    </Dialog>
  );
};
