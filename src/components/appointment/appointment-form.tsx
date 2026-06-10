// src/components/forms/AppointmentForm.tsx

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSelector } from '@tanstack/react-store';
import { format } from 'date-fns';
import { Activity, Calendar as CalendarIcon, Stethoscope, User } from 'lucide-react';
import * as React from 'react';
import { toast } from 'sonner';
import * as z from 'zod';

import { cn } from '#/lib/utils';
import {
  createAppointment,
  getAvailableTimeSlots,
  listDoctors,
  listPatients,
  listServices,
  updateAppointment
} from '#/server/appointment';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { useAppForm, useFormFields } from '@/components/ui/tanstack-form';
import { AppointmentStatusSchema } from '@/lib/schema';

import type { AppointmentStatus } from '../../generated/prisma/enums';

// Schema for appointment form
const appointmentFormSchema = z.object({
  id: z.string(),
  serviceId: z.string(),
  patientId: z.string().min(1, 'Please select a patient'),
  doctorId: z.string().min(1, 'Please select a doctor'),
  appointmentDate: z.date(),
  startTime: z.string().min(1, 'Please select a start time'),
  endTime: z.string(),
  type: z.string().min(1).catch('CONSULTATION'),
  status: AppointmentStatusSchema,
  note: z.string(),
  reason: z.string(),
  duration: z.number().min(15).max(120),
  isVirtual: z.boolean(),
  sendReminder: z.boolean(),
  reminderMethod: z.string()
});

type AppointmentFormValues = z.infer<typeof appointmentFormSchema>;

// Time slots (30-minute intervals)
const timeSlots = Array.from({ length: 48 }, (_, i) => {
  const hour = Math.floor(i / 2);
  const minute = (i % 2) * 30;
  const time = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
  return {
    value: time,
    label: format(new Date().setHours(hour, minute), 'h:mm a')
  };
});

const appointmentTypes = [
  { value: 'CONSULTATION', label: 'Consultation' },
  { value: 'CHECKUP', label: 'Checkup' },
  { value: 'FOLLOW_UP', label: 'Follow-up' },
  { value: 'EMERGENCY', label: 'Emergency' },
  { value: 'VACCINATION', label: 'Vaccination' },
  { value: 'PROCEDURE', label: 'Procedure' }
];

type AppointmentFormProps = {
  defaultPatientId?: string;
  defaultDoctorId?: string;
  initialData?: Partial<AppointmentFormValues>;
  onCancel?: () => void;
  onSuccess?: () => void;
};

export function AppointmentForm({
  defaultPatientId,
  defaultDoctorId,
  initialData,
  onSuccess,
  onCancel
}: AppointmentFormProps) {
  const queryClient = useQueryClient();
  const [availableSlots, setAvailableSlots] = React.useState<Array<{ startTime: string; endTime: string }>>([]);
  const [checkingAvailability, setCheckingAvailability] = React.useState(false);

  const { data: patientsData = [], isLoading: patientsLoading } = useQuery({
    queryKey: ['patients', { search: '', page: 1, pageSize: 100 }],
    queryFn: () => listPatients({ data: { search: '', page: 1, pageSize: 100 } }),
    select: res => res.data || [] // Extracts the inner array directly
  });

  // Fetch doctors using server function
  const { data: doctorsData = [], isLoading: doctorsLoading } = useQuery({
    queryKey: ['doctors', { search: '', page: 1, pageSize: 100 }],
    queryFn: () => listDoctors({ data: { search: '', page: 1, pageSize: 100 } }),
    select: res => res.data || []
  });

  // Fetch services using server function
  const { data: servicesData = [] } = useQuery({
    queryKey: ['services', { search: '', page: 1, pageSize: 100 }],
    queryFn: () => listServices({ data: { search: '', page: 1, pageSize: 100 } }),
    select: res => res.data || []
  });
  // Check availability mutation
  const checkAvailability = useMutation({
    mutationFn: async (input: { doctorId: string; date: Date; serviceId?: string }) => {
      const response = await getAvailableTimeSlots({ data: input });
      if (response.success && Array.isArray(response.data)) {
        return {
          availableSlots: response.data.map((slot: string) => ({
            startTime: slot,
            endTime: '' // End time is calculated based on duration in the component
          }))
        };
      }
      throw new Error(response.error || 'Failed to fetch slots');
    },
    onSuccess: resp => {
      setAvailableSlots(resp.availableSlots || []);
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to check availability');
      setAvailableSlots([]);
    }
  });

  // Create appointment mutation
  const { mutate: createAppointmentMutation, isPending: isCreatePending } = useMutation({
    mutationFn: createAppointment,
    onSuccess: () => {
      toast.success('Appointment created successfully');
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      onSuccess?.();
    },
    onError(error) {
      console.error(error);
      toast.error(error.message || 'Failed to create appointment');
    }
  });

  // Update appointment mutation
  const { mutate: updateAppointmentMutation, isPending: isUpdatePending } = useMutation({
    mutationFn: updateAppointment,
    onSuccess: () => {
      toast.success('Appointment updated successfully');
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      onSuccess?.();
    },
    onError(error) {
      console.error(error);
      toast.error(error.message || 'Failed to update appointment');
    }
  });

  const isPending = isCreatePending || isUpdatePending;

  const form = useAppForm({
    defaultValues: {
      id: initialData?.id || '',
      patientId: initialData?.patientId ?? defaultPatientId ?? '',
      doctorId: initialData?.doctorId ?? defaultDoctorId ?? '',
      appointmentDate: initialData?.appointmentDate ?? new Date(),
      startTime: initialData?.startTime ?? '09:00',
      endTime: initialData?.endTime ?? '09:30',
      type: initialData?.type ?? 'CONSULTATION',
      status: (initialData?.status as AppointmentStatus) ?? 'SCHEDULED',
      note: initialData?.note ?? '',
      reason: initialData?.reason ?? '',
      duration: initialData?.duration ?? 30,
      serviceId: initialData?.serviceId ?? '',
      isVirtual: initialData?.isVirtual ?? false,
      sendReminder: initialData?.sendReminder ?? true,
      reminderMethod: initialData?.reminderMethod ?? 'EMAIL'
    } satisfies AppointmentFormValues,
    validators: {
      onSubmit: appointmentFormSchema
    },
    onSubmit: async ({ value }) => {
      const appointmentDateTime = new Date(value.appointmentDate);
      const [startHour = 0, startMinute = 0] = value.startTime.split(':').map(Number);
      appointmentDateTime.setHours(startHour, startMinute, 0, 0);

      const payload = {
        doctorId: value.doctorId,
        patientId: value.patientId,
        appointmentDate: appointmentDateTime,
        type: value.type,
        note: value.note,
        reason: value.reason,
        time: value.startTime,
        duration: value.duration,
        serviceId: value.serviceId || ''
      };

      if (value.id) {
        updateAppointmentMutation({ data: { id: value.id, ...payload } });
      } else {
        createAppointmentMutation({ data: payload });
      }
    }
  });

  const formValues = useSelector(form.store, s => s.values);

  // Check availability when doctor, date, or service changes
  React.useEffect(() => {
    if (formValues.doctorId && formValues.appointmentDate) {
      setCheckingAvailability(true);
      checkAvailability.mutate(
        {
          doctorId: formValues.doctorId,
          date: formValues.appointmentDate,
          serviceId: formValues.serviceId || undefined
        },
        {
          onSettled: () => setCheckingAvailability(false)
        }
      );
    }
  }, [formValues.doctorId, formValues.appointmentDate, formValues.serviceId, checkAvailability.mutate]);

  // Auto-calculate end time based on start time and duration
  React.useEffect(() => {
    if (formValues.startTime && formValues.duration) {
      const [hours = 0, minutes = 0] = formValues.startTime.split(':').map(Number);
      const totalMinutes = hours * 60 + minutes + formValues.duration;
      const endHours = Math.floor(totalMinutes / 60);
      const endMinutes = totalMinutes % 60;
      const endTime = `${endHours.toString().padStart(2, '0')}:${endMinutes.toString().padStart(2, '0')}`;
      if (endTime !== formValues.endTime) {
        form.setFieldValue('endTime', endTime);
      }
    }
  }, [formValues.startTime, formValues.duration, formValues.endTime, form]);

  const { FormSelectField, FormTextField, FormSwitchField, FormTextareaField } = useFormFields<AppointmentFormValues>();

  const patients = patientsData;
  const doctors = doctorsData;
  const services = servicesData;

  return (
    <Card className='mx-auto w-full max-w-4xl'>
      <CardHeader>
        <CardTitle className='font-bold text-2xl'>
          {initialData?.appointmentDate ? 'Edit Appointment' : 'Schedule New Appointment'}
        </CardTitle>
        <p className='text-muted-foreground'>Fill in the details to schedule a patient appointment</p>
      </CardHeader>
      <CardContent>
        <form.AppForm>
          <form.Form className='space-y-6'>
            {/* Patient & Doctor Selection */}
            <div className='space-y-4'>
              <h3 className='flex items-center gap-2 font-semibold text-lg'>
                <User className='h-5 w-5' />
                Patient & Doctor Information
              </h3>
              <Separator />
              <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                <FormSelectField
                  label='Patient'
                  name='patientId'
                  options={patients.map(p => ({
                    value: p.id,
                    label: `${p.firstName} ${p.lastName}`
                  }))}
                  placeholder={patientsLoading ? 'Loading...' : 'Select patient'}
                  required
                  validators={{
                    onBlur: z.string().min(1, 'Please select a patient')
                  }}
                />

                <FormSelectField
                  label='Doctor'
                  name='doctorId'
                  options={doctors.map(d => ({
                    value: d.id,
                    label: `Dr. ${d.name} - ${d.specialization || 'General'}`
                  }))}
                  placeholder={doctorsLoading ? 'Loading...' : 'Select doctor'}
                  required
                  validators={{
                    onBlur: z.string().min(1, 'Please select a doctor')
                  }}
                />
              </div>
            </div>

            {/* Date & Time */}
            <div className='space-y-4'>
              <h3 className='flex items-center gap-2 font-semibold text-lg'>
                <CalendarIcon className='h-5 w-5' />
                Date & Time
              </h3>
              <Separator />
              <div className='grid grid-cols-1 gap-4 md:grid-cols-3'>
                {/* Date Picker */}
                <form.AppField name='appointmentDate'>
                  {field => (
                    <div className='space-y-2'>
                      <Label>Appointment Date *</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            className={cn(
                              'w-full justify-start text-left font-normal',
                              !field.state.value && 'text-muted-foreground'
                            )}
                            variant='outline'
                          >
                            <CalendarIcon className='mr-2 h-4 w-4' />
                            {field.state.value ? format(field.state.value, 'PPP') : 'Pick a date'}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent
                          align='start'
                          className='w-auto p-0'
                        >
                          <Calendar
                            disabled={date => date < new Date()}
                            mode='single'
                            onSelect={date => date && field.handleChange(date)}
                            selected={field.state.value}
                          />
                        </PopoverContent>
                      </Popover>
                      {field.state.meta.isTouched && field.state.meta.errors.length > 0 && (
                        <p className='text-red-500 text-sm'>{field.state.meta.errors.join(', ')}</p>
                      )}
                    </div>
                  )}
                </form.AppField>

                <FormSelectField
                  label='Start Time'
                  name='startTime'
                  options={
                    availableSlots.length > 0
                      ? availableSlots.map(slot => ({
                          value: slot.startTime,
                          label: `${slot.startTime} - ${slot.endTime}`
                        }))
                      : timeSlots
                  }
                  placeholder={checkingAvailability ? 'Checking availability...' : 'Select start time'}
                  required
                  validators={{
                    onBlur: z.string().min(1, 'Please select start time')
                  }}
                />

                <FormTextField
                  label='Duration (minutes)'
                  max={120}
                  min={15}
                  name='duration'
                  placeholder='30'
                  required
                  step={15}
                  type='number'
                  validators={{
                    onBlur: z.number().min(15, 'Minimum 15 minutes').max(120, 'Maximum 120 minutes')
                  }}
                />
              </div>
              <div className='text-muted-foreground text-sm'>
                End time:{' '}
                {formValues.endTime
                  ? format(
                      new Date().setHours(
                        Number.parseInt(formValues.endTime.split(':')[0] ?? '', 10),
                        Number.parseInt(formValues.endTime.split(':')[1] ?? '', 10)
                      ),
                      'h:mm a'
                    )
                  : 'Not set'}
              </div>
            </div>

            {/* Appointment Details */}
            <div className='space-y-4'>
              <h3 className='flex items-center gap-2 font-semibold text-lg'>
                <Stethoscope className='h-5 w-5' />
                Appointment Details
              </h3>
              <Separator />
              <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                <FormSelectField
                  label='Appointment Type'
                  name='type'
                  options={appointmentTypes.map(t => ({
                    value: t.value,
                    label: t.label
                  }))}
                  placeholder='Select type'
                  required
                />

                <FormSelectField
                  label='Service (Optional)'
                  name='serviceId'
                  options={services.map(s => ({
                    value: s.id.toString(),
                    label: s.serviceName
                  }))}
                  placeholder='Select service'
                />

                <FormSwitchField
                  description='Conduct appointment via video call'
                  label='Virtual Appointment'
                  name='isVirtual'
                />

                <FormSwitchField
                  description='Send appointment reminder to patient'
                  label='Send Reminder'
                  name='sendReminder'
                />
              </div>

              {/* Reminder Method (conditional) */}
              {formValues.sendReminder && (
                <div className='mt-4'>
                  <FormSelectField
                    label='Reminder Method'
                    name='reminderMethod'
                    options={[
                      { value: 'EMAIL', label: 'Email' },
                      { value: 'SMS', label: 'SMS' },
                      { value: 'BOTH', label: 'Both' }
                    ]}
                  />
                </div>
              )}
            </div>

            {/* Medical Information */}
            <div className='space-y-4'>
              <h3 className='flex items-center gap-2 font-semibold text-lg'>
                <Activity className='h-5 w-5' />
                Medical Information
              </h3>
              <Separator />
              <FormTextareaField
                label='Reason for Visit'
                name='reason'
                placeholder='What brings the patient in today?'
                rows={2}
              />
              <FormTextareaField
                label='Notes'
                name='note'
                placeholder='Any additional information...'
                rows={3}
              />
            </div>

            {/* Status Badge Display */}
            {formValues.status && (
              <div className='flex items-center gap-2 rounded-lg bg-muted p-3'>
                <span className='font-medium text-sm'>Status:</span>
                <Badge
                  className={cn(
                    formValues.status === 'SCHEDULED' && 'bg-green-500',
                    formValues.status === 'PENDING' && 'bg-yellow-500',
                    formValues.status === 'COMPLETED' && 'bg-blue-500',
                    formValues.status === 'CANCELLED' && 'bg-red-500'
                  )}
                >
                  {formValues.status}
                </Badge>
              </div>
            )}

            {/* Actions */}
            <Separator />
            <div className='flex justify-end gap-4'>
              {onCancel && (
                <Button
                  disabled={isPending}
                  onClick={onCancel}
                  type='button'
                  variant='outline'
                >
                  Cancel
                </Button>
              )}
              <form.SubmitButton
                className='min-w-30'
                disabled={isPending}
              >
                {isPending
                  ? initialData?.appointmentDate
                    ? 'Updating...'
                    : 'Scheduling...'
                  : initialData?.appointmentDate
                    ? 'Update Appointment'
                    : 'Schedule Appointment'}
              </form.SubmitButton>
            </div>
          </form.Form>
        </form.AppForm>
      </CardContent>
    </Card>
  );
}
