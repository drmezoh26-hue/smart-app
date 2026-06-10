'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { createNewStaff } from '@/server/admin';

import { Button } from '../ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '../ui/sheet';
import { useAppForm } from '../ui/tanstack-form';

const STAFF_ROLES = [
  { label: 'Nurse', value: 'NURSE' },
  { label: 'Laboratory', value: 'LAB_TECHNICIAN' }
] as const;

type StaffFormValues = {
  name: string;
  email: string;
  phone: string;
  role: 'NURSE' | 'LAB_TECHNICIAN';
  address: string;
  department: string;
  licenseNumber: string;
  password?: string;
};

export const StaffForm = () => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const form = useAppForm({
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      role: 'NURSE',
      address: '',
      department: '',
      img: '',
      licenseNumber: '',
      password: ''
    } as StaffFormValues,
    validators: {
      onChange: values => {
        const newErrors: Partial<Record<keyof StaffFormValues, string>> = {};

        if (!values.value.name || values.value.name.length < 2) {
          newErrors.name = 'Name must be at least 2 characters';
        }
        if (!values.value.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.value.email)) {
          newErrors.email = 'Please enter a valid email address';
        }
        if (!values.value.phone || values.value.phone.length < 10) {
          newErrors.phone = 'Please enter a valid phone number';
        }
        if (!values.value.department) {
          newErrors.department = 'Department is required';
        }
        if (!values.value.licenseNumber) {
          newErrors.licenseNumber = 'License number is required';
        }

        return newErrors;
      }
    },
    onSubmit: async ({ value }) => {
      try {
        const result = await createNewStaff({
          data: {
            name: value.name,
            role: value.role,
            phone: value.phone,
            email: value.email,
            address: value.address,
            password: value.password || '',
            licenseNumber: value.licenseNumber,
            department: value.department
          }
        });

        if (result.success) {
          form.reset();
          setIsOpen(false);

          // Invalidate queries to refresh the staff list
          await queryClient.invalidateQueries({ queryKey: ['staffs'] });
          await queryClient.invalidateQueries({ queryKey: ['admin', 'stats'] });

          toast.success('Staff member added successfully');

          if (result.data?.id) {
            navigate({ to: '/record/staffs' });
          }
        } else {
          toast.error(result.message || 'Failed to add staff member');
        }
      } catch (error) {
        toast.error('Something went wrong');
        console.error('[StaffForm]', error);
      }
    }
  });

  return (
    <Sheet
      onOpenChange={setIsOpen}
      open={isOpen}
    >
      <SheetTrigger asChild>
        <Button className='gap-2'>
          <Plus size={20} />
          New Staff
        </Button>
      </SheetTrigger>

      <SheetContent className='w-full max-w-2xl overflow-y-auto rounded-xl rounded-r-xl p-0 md:max-w-3xl'>
        <div className='p-6'>
          <SheetHeader className='mb-6'>
            <SheetTitle>Add New Staff Member</SheetTitle>
            <p className='text-muted-foreground text-sm'>
              Fill in the information to create a new nurse or laboratory technician profile
            </p>
          </SheetHeader>

          <form.Form>
            <div className='space-y-6'>
              {/* Role Selection */}
              <form.AppField name='role'>
                {field => (
                  <fieldset className='space-y-3'>
                    <legend className='block font-medium text-sm'>
                      Staff Role <span className='text-destructive'>*</span>
                    </legend>
                    <div className='flex gap-4'>
                      {STAFF_ROLES.map(role => (
                        <label
                          className='flex cursor-pointer items-center gap-2'
                          key={role.value}
                        >
                          <input
                            checked={field.state.value === role.value}
                            className='h-4 w-4 accent-blue-600'
                            name={field.name}
                            onChange={e => field.handleChange(e.target.value as 'NURSE' | 'LAB_TECHNICIAN')}
                            type='radio'
                            value={role.value}
                          />
                          <span className='text-sm'>{role.label}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}
              </form.AppField>

              <div className='grid gap-4 md:grid-cols-2'>
                <form.AppField name='name'>
                  {field => (
                    <field.TextField
                      label='Full Name'
                      placeholder='Jane Doe'
                    />
                  )}
                </form.AppField>

                <form.AppField name='email'>
                  {field => (
                    <field.TextField
                      label='Email Address'
                      placeholder='jane@hospital.com'
                      type='email'
                    />
                  )}
                </form.AppField>

                <form.AppField name='phone'>
                  {field => (
                    <field.TextField
                      label='Phone Number'
                      placeholder='9225600735'
                    />
                  )}
                </form.AppField>

                <form.AppField name='licenseNumber'>
                  {field => (
                    <field.TextField
                      label='License Number'
                      placeholder='LIC-88273'
                    />
                  )}
                </form.AppField>
              </div>

              <form.AppField name='department'>
                {field => (
                  <field.TextField
                    label='Department'
                    placeholder="Children's Ward"
                  />
                )}
              </form.AppField>

              <form.AppField name='address'>
                {field => (
                  <field.TextareaField
                    label='Address'
                    placeholder='Full home address'
                  />
                )}
              </form.AppField>

              <form.AppField name='password'>
                {field => (
                  <field.TextField
                    label='Password'
                    placeholder='Temporary password'
                    type='password'
                  />
                )}
              </form.AppField>

              <div className='flex justify-end gap-3 pt-4'>
                <Button
                  onClick={() => setIsOpen(false)}
                  type='button'
                  variant='outline'
                >
                  Cancel
                </Button>
                <form.SubscribeButton label='Add Staff' />
              </div>
            </div>
          </form.Form>
        </div>
      </SheetContent>
    </Sheet>
  );
};
