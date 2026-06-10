import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { createNewDoctor as createDoctorFn } from '@/server/admin';
import { SPECIALIZATION } from '@/utils/seetings';

import { WorkingScheduleInput } from '../switch';
import { useAppForm } from '../ui/tanstack-form';

// Working days options
const WORKING_DAYS = [
  { label: 'Sunday', value: 'sunday' },
  { label: 'Monday', value: 'monday' },
  { label: 'Tuesday', value: 'tuesday' },
  { label: 'Wednesday', value: 'wednesday' },
  { label: 'Thursday', value: 'thursday' },
  { label: 'Friday', value: 'friday' },
  { label: 'Saturday', value: 'saturday' }
] as const;

// Employment types
const EMPLOYMENT_TYPES = [
  { label: 'Full-Time', value: 'FULL' },
  { label: 'Part-Time', value: 'PART' }
] as const;

type WorkingDayValue = (typeof WORKING_DAYS)[number]['value'];

type WorkScheduleDay = {
  day: WorkingDayValue;
  startTime: string;
  closeTime: string;
};

export function DoctorForm() {
  const [isOpen, setIsOpen] = useState(false);
  const [workSchedule, setWorkSchedule] = useState<WorkScheduleDay[]>([]);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const form = useAppForm({
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      specialization: '',
      licenseNumber: '',
      address: '',
      department: '',
      type: 'FULL' as 'FULL' | 'PART',
      password: '',
      img: ''
    },
    validators: {
      onChange: ({ value }) => {
        const errors: Record<string, string> = {};

        if (!value.name || value.name.length < 2) {
          errors.name = 'Name must be at least 2 characters';
        }
        if (!value.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email)) {
          errors.email = 'Please enter a valid email address';
        }
        if (!value.phone || value.phone.length < 10) {
          errors.phone = 'Please enter a valid phone number';
        }
        if (!value.specialization) {
          errors.specialization = 'Please select a specialization';
        }
        if (!value.licenseNumber) {
          errors.licenseNumber = 'License number is required';
        }
        if (!value.address || value.address.length < 5) {
          errors.address = 'Address must be at least 5 characters';
        }
        if (!value.department) {
          errors.department = 'Department is required';
        }
        if (value.password && value.password.length < 8) {
          errors.password = 'Password must be at least 8 characters';
        }

        return errors;
      }
    },
    onSubmit: async ({ value }) => {
      if (workSchedule.length === 0) {
        toast.error('Please select at least one working day');
        return;
      }

      try {
        const result = await createDoctorFn({
          data: {
            name: value.name,
            email: value.email,
            phone: value.phone,
            specialization: value.specialization,
            licenseNumber: value.licenseNumber,
            address: value.address,
            department: value.department,
            type: value.type,
            password: value.password,
            img: value.img,
            work_schedule: workSchedule.map(schedule => ({
              day: schedule.day,
              startTime: schedule.startTime,
              closeTime: schedule.closeTime
            }))
          }
        });

        if (result.success) {
          form.reset();
          setWorkSchedule([]);
          setIsOpen(false);

          // Invalidate queries to refresh the doctors list
          await queryClient.invalidateQueries({ queryKey: ['doctors'] });
          await queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });

          toast.success(result.message || 'Doctor added successfully');

          // Optional: Navigate to the new doctor's profile
          if (result.data?.id) {
            navigate({ to: `/record/doctors/${result.data.id}` });
          }
        } else {
          toast.error(result.message || 'Failed to add doctor');
        }
      } catch (error) {
        toast.error('Something went wrong');
        console.error('[DoctorForm]', error);
      }
    }
  });

  // Auto-populate department based on selected specialization
  const handleSpecializationChange = (value: string) => {
    form.setFieldValue('specialization', value);
    const department = SPECIALIZATION.find(spec => spec.value === value);
    if (department) {
      form.setFieldValue('department', department.department);
    }
  };

  return (
    <Sheet
      onOpenChange={setIsOpen}
      open={isOpen}
    >
      <SheetTrigger asChild>
        <Button className='gap-2'>
          <Plus size={20} />
          Add Doctor
        </Button>
      </SheetTrigger>

      <SheetContent className='w-full max-w-2xl overflow-y-auto rounded-xl rounded-r-xl p-0 md:max-w-3xl'>
        <div className='p-6'>
          <SheetHeader className='mb-6'>
            <SheetTitle>Add New Doctor</SheetTitle>
            <p className='text-muted-foreground text-sm'>
              Fill in the doctor's information to create a new medical staff profile
            </p>
          </SheetHeader>

          <form.Form>
            <div className='space-y-6'>
              {/* Employment Type Selection */}
              <form.AppField name='type'>
                {field => (
                  <fieldset className='space-y-3'>
                    <legend className='block font-medium text-sm'>
                      Employment Type <span className='text-destructive'>*</span>
                    </legend>
                    <div className='flex gap-4'>
                      {EMPLOYMENT_TYPES.map(type => (
                        <label
                          className='flex cursor-pointer items-center gap-2'
                          key={type.value}
                        >
                          <input
                            checked={field.state.value === type.value}
                            className='h-4 w-4 accent-blue-600'
                            name={field.name}
                            onChange={e => field.handleChange(e.target.value as 'FULL' | 'PART')}
                            type='radio'
                            value={type.value}
                          />
                          <span className='text-sm'>{type.label}</span>
                        </label>
                      ))}
                    </div>
                    {field.state.meta.errors.map((error, idx) => (
                      <p
                        className='text-destructive text-sm'
                        key={idx}
                      >
                        {String(error)}
                      </p>
                    ))}
                  </fieldset>
                )}
              </form.AppField>

              {/* Basic Information */}
              <div className='space-y-4'>
                <h3 className='font-semibold text-lg'>Basic Information</h3>
                <div className='grid gap-4 md:grid-cols-2'>
                  <form.AppField name='name'>
                    {field => (
                      <field.TextField
                        label='Full Name'
                        placeholder='Dr. John Doe'
                      />
                    )}
                  </form.AppField>

                  <form.AppField name='email'>
                    {field => (
                      <field.TextField
                        label='Email Address'
                        placeholder='doctor@hospital.com'
                        type='email'
                      />
                    )}
                  </form.AppField>

                  <form.AppField name='phone'>
                    {field => (
                      <field.TextField
                        label='Phone Number'
                        placeholder='+1 234 567 8900'
                      />
                    )}
                  </form.AppField>

                  <form.AppField name='licenseNumber'>
                    {field => (
                      <field.TextField
                        label='License Number'
                        placeholder='MD-12345'
                      />
                    )}
                  </form.AppField>
                </div>
              </div>

              {/* Professional Information */}
              <div className='space-y-4'>
                <h3 className='font-semibold text-lg'>Professional Information</h3>
                <div className='grid gap-4 md:grid-cols-2'>
                  <form.AppField name='specialization'>
                    {field => (
                      <div className='space-y-2'>
                        <label
                          className='block font-medium text-sm'
                          htmlFor='specialization-select'
                        >
                          Specialization <span className='text-destructive'>*</span>
                        </label>
                        <select
                          className='flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:font-medium file:text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50'
                          id='specialization-select'
                          onChange={e => handleSpecializationChange(e.target.value)}
                          value={field.state.value}
                        >
                          <option value=''>Select specialization</option>
                          {SPECIALIZATION.map(spec => (
                            <option
                              key={spec.value}
                              value={spec.value}
                            >
                              {spec.label}
                            </option>
                          ))}
                        </select>
                        {field.state.meta.errors.map((error, idx) => (
                          <p
                            className='text-destructive text-sm'
                            key={idx}
                          >
                            {String(error)}
                          </p>
                        ))}
                      </div>
                    )}
                  </form.AppField>

                  <form.AppField name='department'>
                    {field => (
                      <field.TextField
                        disabled
                        label='Department'
                        placeholder='Auto-filled based on specialization'
                      />
                    )}
                  </form.AppField>
                </div>

                <form.AppField name='address'>
                  {field => (
                    <field.TextareaField
                      label='Address'
                      placeholder='Clinic address, hospital name, etc.'
                      rows={2}
                    />
                  )}
                </form.AppField>
              </div>

              {/* Account Information */}
              <div className='space-y-4'>
                <h3 className='font-semibold text-lg'>Account Information</h3>
                <form.AppField name='password'>
                  {field => (
                    <field.TextField
                      label='Password (Optional)'
                      placeholder='Leave blank to auto-generate'
                      type='password'
                    />
                  )}
                </form.AppField>

                <form.AppField name='img'>
                  {field => (
                    <field.TextField
                      label='Profile Image URL'
                      placeholder='https://example.com/doctor-photo.jpg'
                    />
                  )}
                </form.AppField>
              </div>

              {/* Working Schedule */}
              <div className='space-y-4'>
                <div>
                  <h3 className='font-semibold text-lg'>Working Schedule</h3>
                  <p className='text-muted-foreground text-sm'>Configure the doctor's weekly availability</p>
                </div>

                <WorkingScheduleInput
                  data={WORKING_DAYS.map(day => ({
                    label: day.label,
                    value: day.value
                  }))}
                  onChange={schedule => {
                    setWorkSchedule(schedule as WorkScheduleDay[]);
                  }}
                />
              </div>

              {/* Submit Button */}
              <div className='flex justify-end gap-3 pt-4'>
                <Button
                  onClick={() => setIsOpen(false)}
                  type='button'
                  variant='outline'
                >
                  Cancel
                </Button>
                <form.SubscribeButton label='Add Doctor' />
              </div>
            </div>
          </form.Form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
