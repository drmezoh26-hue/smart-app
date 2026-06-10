// src/components/forms/book-appointment.tsx
'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { UserPen } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { ProfileImage } from '@/components/profile-image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { createNewAppointment } from '@/server/appointment';
import type { Doctor, Patient } from '@/types/interfaces';
import { generateTimes } from '@/utils';

import { useAppForm } from '../ui/tanstack-form';

// Appointment type options
const APPOINTMENT_TYPES = [
  { label: 'General Consultation', value: 'General Consultation' },
  { label: 'General Check up', value: 'General Check Up' },
  { label: 'Antenatal', value: 'Antenatal' },
  { label: 'Maternity', value: 'Maternity' },
  { label: 'Lab Test', value: 'Lab Test' },
  { label: 'ANT', value: 'ANT' }
];

type AppointmentFormValues = {
  doctorId: string;
  appointmentDate: string;
  time: string;
  type: string;
  note?: string;
};

interface BookAppointmentProps {
  data: Patient;
  doctors: Doctor[];
}

export function BookAppointment({ data, doctors }: BookAppointmentProps) {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const appointmentTimes = generateTimes(8, 17, 30);
  const patientName = `${data?.firstName} ${data?.lastName}`;

  const form = useAppForm({
    defaultValues: {
      doctorId: '',
      appointmentDate: '',
      time: '',
      type: '',
      note: ''
    },
    validators: {
      onChange: values => {
        const newErrors: Partial<Record<keyof AppointmentFormValues, string>> = {};
        if (!values.value.doctorId) newErrors.doctorId = 'Please select a physician';
        if (!values.value.appointmentDate) newErrors.appointmentDate = 'Please select a date';
        if (!values.value.time) newErrors.time = 'Please select a time';
        if (!values.value.type) newErrors.type = 'Please select an appointment type';
        return newErrors;
      }
    },
    onSubmit: async ({ value }) => {
      if (!value.doctorId || !value.appointmentDate || !value.time || !value.type) {
        throw new Error('Please fill in all required fields');
      }
      try {
        const newData = {
          ...value,
          patientId: data?.id ?? 'N/A'
        };

        const result = await createNewAppointment({ data: newData });

        if (result.success) {
          form.reset();
          setIsOpen(false);

          // Invalidate and refetch appointments queries
          await queryClient.invalidateQueries({ queryKey: ['appointments'] });
          await queryClient.invalidateQueries({ queryKey: ['patient', 'appointments', data?.id] });

          toast.success('Appointment created successfully');

          // Optional: Navigate to the new appointment
          if (result.data?.id) {
            navigate({ to: `/record/appointments/${result.data.id}` });
          }
        } else {
          toast.error(result.message || 'Failed to create appointment');
        }
      } catch (error) {
        toast.error('Something went wrong. Try again later.');
        console.error('[BookAppointment]', error);
      }
    }
  });

  return (
    <Sheet
      onOpenChange={setIsOpen}
      open={isOpen}
    >
      <SheetTrigger asChild>
        <Button
          className='flex w-full items-center justify-start gap-2 bg-blue-600 font-light text-sm text-white hover:bg-blue-700'
          variant='ghost'
        >
          <UserPen size={16} />
          Book Appointment
        </Button>
      </SheetTrigger>

      <SheetContent className='w-full max-w-lg rounded-xl rounded-r-2xl p-0 md:max-w-xl'>
        <div className='h-full overflow-y-auto p-6'>
          <SheetHeader className='mb-6'>
            <SheetTitle>Book New Appointment</SheetTitle>
          </SheetHeader>

          <form
            className='space-y-6'
            onSubmit={e => {
              e.preventDefault();
              e.stopPropagation();
              form.handleSubmit();
            }}
          >
            {/* Patient Info Card */}
            <div className='flex items-center gap-4 rounded-lg border bg-muted/30 p-4'>
              <ProfileImage
                bgColor={data?.colorCode ?? undefined}
                className='size-14 border'
                name={patientName}
                url={data?.img ?? undefined}
              />
              <div>
                <p className='font-semibold'>{patientName}</p>
                <p className='text-muted-foreground text-sm capitalize'>{data?.gender?.toLowerCase()}</p>
                <p className='text-muted-foreground text-xs'>{data?.email}</p>
              </div>
            </div>

            {/* Appointment Type Field */}
            <form.AppField name='type'>
              {field => (
                <field.SelectField
                  label='Appointment Type'
                  options={APPOINTMENT_TYPES}
                  placeholder='Select appointment type'
                />
              )}
            </form.AppField>

            {/* Doctor Selection Field */}
            <form.AppField name='doctorId'>
              {field => (
                <field.SelectField
                  label='Physician'
                  options={doctors.map(doctor => ({
                    label: (
                      <div className='flex items-center gap-3'>
                        <ProfileImage
                          bgColor={doctor?.colorCode ?? undefined}
                          name={doctor?.name}
                          textClassName='text-sm'
                          url={doctor?.img ?? undefined}
                        />
                        <div className='flex flex-col'>
                          <p className='font-medium'>{doctor.name}</p>
                          <p className='text-muted-foreground text-xs'>{doctor.specialization}</p>
                        </div>
                      </div>
                    ),
                    value: doctor.id
                  }))}
                  placeholder='Select physician'
                />
              )}
            </form.AppField>

            {/* Date and Time Fields */}
            <div className='grid gap-4 sm:grid-cols-2'>
              <form.AppField name='appointmentDate'>
                {field => (
                  <div className='space-y-2'>
                    <Label htmlFor={field.name}>Date</Label>
                    <Input
                      id={field.name}
                      onChange={e => field.handleChange(e.target.value)}
                      type='date'
                    />
                  </div>
                )}
              </form.AppField>

              <form.AppField name='time'>
                {field => (
                  <field.SelectField
                    label='Time'
                    options={appointmentTimes}
                    placeholder='Select time'
                  />
                )}
              </form.AppField>
            </div>

            {/* Notes Field */}
            <form.AppField name='note'>
              {field => (
                <div className='space-y-2'>
                  <Label htmlFor={field.name}>Additional Notes (Optional)</Label>
                  <Textarea
                    id={field.name}
                    onChange={e => field.handleChange(e.target.value)}
                    placeholder='Any additional information about the appointment...'
                  />
                </div>
              )}
            </form.AppField>

            {/* Submit Button */}
            <div className='flex justify-end gap-3 pt-4'>
              <Button
                onClick={() => setIsOpen(false)}
                type='button'
                variant='outline'
              >
                Cancel
              </Button>
              <form.Subscribe>
                {({ canSubmit, isSubmitting }) => (
                  <Button
                    disabled={!canSubmit || isSubmitting}
                    type='submit'
                  >
                    {isSubmitting ? 'Booking...' : 'Book Appointment'}
                  </Button>
                )}
              </form.Subscribe>
            </div>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
