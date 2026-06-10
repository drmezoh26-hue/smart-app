'use client';

import { usePowerSync } from '@powersync/react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import type React from 'react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

import { addDiagnosis } from '../server/medical';
import { useAppForm } from './ui/tanstack-form';

interface DataProps {
  id: string;
  patientId: string;
  medicalId?: string;
  doctorId: string;
  label: React.ReactNode;
  onSuccess?: () => void;
}

// const diagnosisSchema = z.object({
//   diagnosis: z.string().min(1, 'Diagnosis is required'),
//   symptoms: z.string().min(1, 'Symptoms are required'),
//   prescribedMedications: z.string().optional(),
//   notes: z.string().optional(),
//   followUpPlan: z.string().optional()
// });

// type DiagnosisForm = z.infer<typeof diagnosisSchema>;

export const MedicalHistoryDialog = ({ id, patientId, medicalId, doctorId, label, onSuccess }: DataProps) => {
  const [open, setOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const queryClient = useQueryClient();
  const router = useRouter();
  const powerSync = usePowerSync();

  const form = useAppForm({
    defaultValues: {
      diagnosis: '',
      symptoms: '',
      prescribedMedications: '',
      notes: '',
      followUpPlan: ''
    },
    onSubmit: async ({ value }) => {
      try {
        setIsLoading(true);

        const result = await addDiagnosis({
          data: {
            data: { ...value, patientId: patientId, medicalId: medicalId || id, doctorId: doctorId.toString() },

            appointmentId: id
          }
        });

        if (result.success) {
          toast.success('Diagnosis added successfully');

          // Sync to PowerSync if available
          if (powerSync && result.data) {
            await powerSync.execute(
              `INSERT INTO diagnosis (
								id, patientId, medicalId, doctorId, diagnosis,
								symptoms, prescribedMedications, notes, followUpPlan,
								createdAt, updatedAt
							) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                result.data.id,
                patientId,
                medicalId || id,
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

          // Invalidate queries
          queryClient.invalidateQueries({ queryKey: ['medical-history', patientId] });
          queryClient.invalidateQueries({ queryKey: ['diagnosis', id] });
          router.invalidate();

          form.reset();
          setOpen(false);

          if (onSuccess) {
            onSuccess();
          }
        } else {
          toast.error(result.message || 'Failed to add diagnosis');
        }
      } catch (error) {
        console.error('Diagnosis error:', error);
        toast.error('Something went wrong');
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
          className='flex items-center justify-center rounded-full bg-blue-600/10 px-1.5 py-1 text-blue-600 text-xs hover:underline md:text-sm'
          variant='outline'
        >
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className='max-h-[90%] max-w-[425px] overflow-y-auto p-8 md:max-w-2xl 2xl:max-w-4xl'>
        <div className='space-y-6'>
          <div>
            <h2 className='font-semibold text-xl'>Add Diagnosis</h2>
            <p className='text-gray-500 text-sm'>Record medical diagnosis for this patient</p>
          </div>

          <form
            className='space-y-4'
            onSubmit={e => {
              e.preventDefault();
              e.stopPropagation();
              form.handleSubmit();
            }}
          >
            <form.Field
              name='diagnosis'
              validators={{
                onChange: ({ value }) => {
                  if (!value) return 'Diagnosis is required';
                  return undefined;
                }
              }}
            >
              {field => (
                <div>
                  <Label htmlFor={field.name}>Diagnosis *</Label>
                  <Input
                    disabled={isLoading}
                    id={field.name}
                    name={field.name}
                    onBlur={field.handleBlur}
                    onChange={e => field.handleChange(e.target.value)}
                    placeholder='Enter diagnosis'
                    value={field.state.value}
                  />
                  {field.state.meta.errors && (
                    <p className='text-red-500 text-sm'>{field.state.meta.errors.join(', ')}</p>
                  )}
                </div>
              )}
            </form.Field>

            <form.Field
              name='symptoms'
              validators={{
                onChange: ({ value }) => {
                  if (!value) return 'Symptoms are required';
                  return undefined;
                }
              }}
            >
              {field => (
                <div>
                  <Label htmlFor={field.name}>Symptoms *</Label>
                  <Textarea
                    disabled={isLoading}
                    id={field.name}
                    name={field.name}
                    onBlur={field.handleBlur}
                    onChange={e => field.handleChange(e.target.value)}
                    placeholder='Enter symptoms'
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
                  <Label htmlFor={field.name}>Prescribed Medications</Label>
                  <Textarea
                    disabled={isLoading}
                    id={field.name}
                    name={field.name}
                    onBlur={field.handleBlur}
                    onChange={e => field.handleChange(e.target.value)}
                    placeholder='Enter prescribed medications'
                    rows={2}
                    value={field.state.value}
                  />
                </div>
              )}
            </form.Field>

            <form.Field name='followUpPlan'>
              {field => (
                <div>
                  <Label htmlFor={field.name}>Follow-up Plan</Label>
                  <Textarea
                    disabled={isLoading}
                    id={field.name}
                    name={field.name}
                    onBlur={field.handleBlur}
                    onChange={e => field.handleChange(e.target.value)}
                    placeholder='Enter follow-up plan'
                    rows={2}
                    value={field.state.value}
                  />
                </div>
              )}
            </form.Field>

            <form.Field name='notes'>
              {field => (
                <div>
                  <Label htmlFor={field.name}>Additional Notes</Label>
                  <Textarea
                    disabled={isLoading}
                    id={field.name}
                    name={field.name}
                    onBlur={field.handleBlur}
                    onChange={e => field.handleChange(e.target.value)}
                    placeholder='Enter additional notes'
                    rows={2}
                    value={field.state.value}
                  />
                </div>
              )}
            </form.Field>

            <div className='flex justify-end gap-3 pt-4'>
              <Button
                disabled={isLoading}
                onClick={() => setOpen(false)}
                type='button'
                variant='outline'
              >
                Cancel
              </Button>
              <form.Subscribe>
                {({ canSubmit, isSubmitting }) => (
                  <Button
                    disabled={!canSubmit || isLoading || isSubmitting}
                    type='submit'
                  >
                    {isLoading ? 'Saving...' : 'Save Diagnosis'}
                  </Button>
                )}
              </form.Subscribe>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
};
