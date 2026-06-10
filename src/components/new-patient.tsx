import { usePowerSync } from '@powersync/react';
import { useForm } from '@tanstack/react-form';
import { useRouter } from '@tanstack/react-router';
import { useState } from 'react';
import { toast } from 'sonner';
import type { z } from 'zod';

import { CustomInput } from '@/components/custom-input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useSession } from '@/lib/auth/client';
import { GENDER, MARITAL_STATUS, RELATION } from '@/lib/constants';
import type { PatientFormSchema } from '@/lib/schema';
import { createNewPatient as createPatient, updatePatientProfile as updatePatient } from '@/server/patient';
import type { Patient } from '@/types/interfaces';

type PatientFormValues = z.infer<typeof PatientFormSchema>;

interface PatientFormProps {
  initialData?: Partial<Patient>;
  type: 'create' | 'update';
  onSuccess?: () => void;
}

export const PatientForm = ({ initialData, type, onSuccess }: PatientFormProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const { data: session } = useSession();
  const powerSync = usePowerSync();

  const form = useForm({
    defaultValues: {
      firstName: initialData?.firstName || session?.user?.name?.split(' ')[0] || '',
      lastName: initialData?.lastName || session?.user?.name?.split(' ')[1] || '',
      email: initialData?.email || session?.user?.email || '',
      phone: initialData?.phone || '',
      address: initialData?.address || '',
      dateOfBirth: initialData?.dateOfBirth ? new Date(initialData.dateOfBirth) : new Date(),
      gender: (initialData?.gender || 'MALE') as 'MALE' | 'FEMALE',
      maritalStatus: (initialData?.maritalStatus || 'SINGLE') as 'MARRIED' | 'SINGLE' | 'DIVORCED' | 'WIDOWED',
      emergencyContactName: initialData?.emergencyContactName || '',
      emergencyContactNumber: initialData?.emergencyContactNumber || '',
      relation: (initialData?.relation || 'other') as 'mother' | 'father' | 'husband' | 'wife' | 'other',
      bloodGroup: initialData?.bloodGroup || '',
      allergies: initialData?.allergies || '',
      medicalConditions: initialData?.medicalConditions || '',
      insuranceNumber: initialData?.insuranceNumber || '',
      insuranceProvider: initialData?.insuranceProvider || '',
      medicalHistory: initialData?.medicalHistory || '',
      privacyConsent: false,
      serviceConsent: false,
      medicalConsent: false
    } as PatientFormValues,
    onSubmit: async ({ value }) => {
      try {
        setIsLoading(true);

        const result =
          type === 'create'
            ? await createPatient({ data: { ...value, createdBy: session?.user?.id as string } })
            : await updatePatient({ data: value });

        if (result.success) {
          toast.success(result.message || `Patient ${type === 'create' ? 'created' : 'updated'} successfully`);

          // Sync to PowerSync if available
          if (powerSync && result.data) {
            const patientData = {
              id: result.data.id,
              firstName: value.firstName,
              lastName: value.lastName,
              email: value.email,
              phone: value.phone,
              dateOfBirth: value.dateOfBirth.getTime(),
              gender: value.gender,
              maritalStatus: value.maritalStatus,
              address: value.address,
              emergencyContactName: value.emergencyContactName,
              emergencyContactNumber: value.emergencyContactNumber,
              relation: value.relation,
              bloodGroup: value.bloodGroup,
              allergies: value.allergies,
              medicalConditions: value.medicalConditions,
              insuranceProvider: value.insuranceProvider,
              insuranceNumber: value.insuranceNumber,
              medicalHistory: value.medicalHistory,
              createdAt: Date.now(),
              updatedAt: Date.now()
            };

            await powerSync.execute(
              `INSERT OR REPLACE INTO patients (
                id, firstName, lastName, email, phone, dateOfBirth, gender,
                maritalStatus, address, emergencyContactName, emergencyContactNumber,
                relation, bloodGroup, allergies, medicalConditions,
                insuranceProvider, insuranceNumber, medicalHistory,
                createdAt, updatedAt
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              Object.values(patientData)
            );
          }

          form.reset();
          router.invalidate();

          if (onSuccess) {
            onSuccess();
          }
        } else {
          toast.error(result.message || `Failed to ${type} patient`);
        }
      } catch (error) {
        console.error('Patient form error:', error);
        toast.error('Something went wrong');
      } finally {
        setIsLoading(false);
      }
    }
  });

  return (
    <Card className='w-full max-w-6xl p-4'>
      <CardHeader>
        <CardTitle>Patient Registration</CardTitle>
        <CardDescription>
          Please provide all the information below to help us understand better and provide good quality service.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <form
          className='mt-5 space-y-8'
          onSubmit={e => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
        >
          <h3 className='font-semibold text-lg'>Personal Information</h3>

          <div className='flex flex-col gap-6 md:flex-row md:gap-4'>
            <form.Field name='firstName'>
              {field => (
                <CustomInput
                  error={field.state.meta.errors?.join(', ')}
                  label='First Name'
                  onBlur={field.handleBlur}
                  onChange={value => field.handleChange(value as string)}
                  placeholder='John'
                  type='input'
                  value={field.state.value}
                />
              )}
            </form.Field>

            <form.Field name='lastName'>
              {field => (
                <CustomInput
                  error={field.state.meta.errors?.join(', ')}
                  label='Last Name'
                  onBlur={field.handleBlur}
                  onChange={value => field.handleChange(value as string)}
                  placeholder='Doe'
                  type='input'
                  value={field.state.value}
                />
              )}
            </form.Field>
          </div>

          <form.Field name='email'>
            {field => (
              <CustomInput
                error={field.state.meta.errors?.join(', ')}
                inputType='email'
                label='Email Address'
                onBlur={field.handleBlur}
                onChange={value => field.handleChange(value as string)}
                placeholder='john@example.com'
                type='input'
                value={field.state.value}
              />
            )}
          </form.Field>

          <div className='flex flex-col gap-6 md:flex-row md:gap-4'>
            <form.Field name='gender'>
              {field => (
                <CustomInput
                  error={field.state.meta.errors?.join(', ')}
                  label='Gender'
                  onChange={value => field.handleChange(value as 'MALE' | 'FEMALE')}
                  options={GENDER}
                  type='select'
                  value={field.state.value}
                />
              )}
            </form.Field>

            <form.Field name='dateOfBirth'>
              {field => (
                <CustomInput
                  error={field.state.meta.errors?.join(', ')}
                  inputType='date'
                  label='Date of Birth'
                  onChange={value => field.handleChange(new Date(value as string))}
                  type='input'
                  value={field.state.value instanceof Date ? field.state.value.toISOString().split('T')[0] : ''}
                />
              )}
            </form.Field>
          </div>

          <div className='flex flex-col gap-6 md:flex-row md:gap-4'>
            <form.Field name='phone'>
              {field => (
                <CustomInput
                  error={field.state.meta.errors?.join(', ')}
                  inputType='tel'
                  label='Contact Number'
                  onChange={value => field.handleChange(value as string)}
                  placeholder='9225600735'
                  type='input'
                  value={field.state.value}
                />
              )}
            </form.Field>

            <form.Field name='maritalStatus'>
              {field => (
                <CustomInput
                  error={field.state.meta.errors?.join(', ')}
                  label='Marital Status'
                  onChange={value => field.handleChange(value as 'MARRIED' | 'SINGLE' | 'DIVORCED' | 'WIDOWED')}
                  options={MARITAL_STATUS}
                  type='select'
                  value={field.state.value}
                />
              )}
            </form.Field>
          </div>

          <form.Field name='address'>
            {field => (
              <CustomInput
                error={field.state.meta.errors?.join(', ')}
                label='Address'
                onChange={value => field.handleChange(value as string)}
                placeholder='1479 Street, Apt 1839-G, NY'
                type='input'
                value={field.state.value}
              />
            )}
          </form.Field>

          <div className='space-y-8'>
            <h3 className='font-semibold text-lg'>Family Information</h3>

            <form.Field name='emergencyContactName'>
              {field => (
                <CustomInput
                  error={field.state.meta.errors?.join(', ')}
                  label='Emergency contact name'
                  onChange={value => field.handleChange(value as string)}
                  placeholder='Anne Smith'
                  type='input'
                  value={field.state.value}
                />
              )}
            </form.Field>

            <form.Field name='emergencyContactNumber'>
              {field => (
                <CustomInput
                  error={field.state.meta.errors?.join(', ')}
                  label='Emergency contact number'
                  onChange={value => field.handleChange(value as string)}
                  placeholder='675444467'
                  type='input'
                  value={field.state.value}
                />
              )}
            </form.Field>

            <form.Field name='relation'>
              {field => (
                <CustomInput
                  error={field.state.meta.errors?.join(', ')}
                  label='Relation'
                  onChange={value => field.handleChange(value as 'mother' | 'father' | 'husband' | 'wife' | 'other')}
                  options={RELATION}
                  type='select'
                  value={field.state.value}
                />
              )}
            </form.Field>
          </div>

          <div className='space-y-8'>
            <h3 className='font-semibold text-lg'>Medical Information</h3>

            <form.Field name='bloodGroup'>
              {field => (
                <CustomInput
                  error={field.state.meta.errors?.join(', ')}
                  label='Blood group'
                  onChange={value =>
                    field.handleChange(
                      value as 'A_NEG' | 'B_POS' | 'B_NEG' | 'AB_POS' | 'AB_NEG' | 'O_POS' | 'O_NEG' | undefined
                    )
                  }
                  placeholder='A+'
                  type='input'
                  value={field.state.value}
                />
              )}
            </form.Field>

            <form.Field name='allergies'>
              {field => (
                <CustomInput
                  error={field.state.meta.errors?.join(', ')}
                  label='Allergies'
                  onChange={value => field.handleChange(value as string)}
                  placeholder='Milk'
                  type='input'
                  value={field.state.value}
                />
              )}
            </form.Field>

            <form.Field name='medicalConditions'>
              {field => (
                <CustomInput
                  error={field.state.meta.errors?.join(', ')}
                  label='Medical conditions'
                  onChange={value => field.handleChange(value as string)}
                  placeholder='Medical conditions'
                  type='input'
                  value={field.state.value}
                />
              )}
            </form.Field>

            <form.Field name='medicalHistory'>
              {field => (
                <CustomInput
                  error={field.state.meta.errors?.join(', ')}
                  label='Medical history'
                  onChange={value => field.handleChange(value as string)}
                  placeholder='Medical history'
                  type='input'
                  value={field.state.value}
                />
              )}
            </form.Field>

            <div className='flex flex-col gap-6 md:flex-row md:gap-4'>
              <form.Field name='insuranceProvider'>
                {field => (
                  <CustomInput
                    error={field.state.meta.errors?.join(', ')}
                    label='Insurance provider'
                    onChange={value => field.handleChange(value as string)}
                    placeholder='Insurance provider'
                    type='input'
                    value={field.state.value}
                  />
                )}
              </form.Field>

              <form.Field name='insuranceNumber'>
                {field => (
                  <CustomInput
                    error={field.state.meta.errors?.join(', ')}
                    label='Insurance number'
                    onChange={value => field.handleChange(value as string)}
                    placeholder='Insurance number'
                    type='input'
                    value={field.state.value}
                  />
                )}
              </form.Field>
            </div>
          </div>

          {type !== 'update' && (
            <div>
              <h3 className='mb-2 font-semibold text-lg'>Consent</h3>
              <div className='space-y-6'>
                <form.Field name='privacyConsent'>
                  {field => (
                    <CustomInput
                      checked={field.state.value}
                      description='I consent to the collection, storage, and use of my personal and health information as outlined in the Privacy Policy.'
                      error={field.state.meta.errors?.join(', ')}
                      label='Privacy Policy Agreement'
                      onChange={checked => field.handleChange(checked as boolean)}
                      type='checkbox'
                    />
                  )}
                </form.Field>

                <form.Field name='serviceConsent'>
                  {field => (
                    <CustomInput
                      checked={field.state.value}
                      description='I agree to the Terms of Service and understand the conditions.'
                      error={field.state.meta.errors?.join(', ')}
                      label='Terms of Service Agreement'
                      onChange={checked => field.handleChange(checked as boolean)}
                      type='checkbox'
                    />
                  )}
                </form.Field>

                <form.Field name='medicalConsent'>
                  {field => (
                    <CustomInput
                      checked={field.state.value}
                      description='I provide informed consent to receive medical treatment and services.'
                      error={field.state.meta.errors?.join(', ')}
                      label='Informed Consent for Medical Treatment'
                      onChange={checked => field.handleChange(checked as boolean)}
                      type='checkbox'
                    />
                  )}
                </form.Field>
              </div>
            </div>
          )}

          <div className='flex justify-end'>
            <form.Subscribe>
              {({ canSubmit, isSubmitting }) => (
                <Button
                  className='w-full px-6 md:w-fit'
                  disabled={!canSubmit || isLoading || isSubmitting}
                  type='submit'
                >
                  {isLoading ? 'Processing...' : type === 'create' ? 'Submit' : 'Update'}
                </Button>
              )}
            </form.Subscribe>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};
