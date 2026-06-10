'use client';

import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { AlertCircle, Calendar, Droplet, Edit2, Heart, Home, type LucideIcon, Mail, Phone, Scale } from 'lucide-react';
import { useState } from 'react';

import { ProfileImage } from '@/components/profile-image';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { Patient } from '@/types/interfaces';
import { calculateAge } from '@/utils';

import { PatientForm } from '../new-patient';

interface PatientDetailsCardProps {
  data: Patient;
  readOnly?: boolean;
  onEdit?: () => void;
  showMedicalInfo?: boolean;
  className?: string;
}

export const PatientDetailsCard = ({
  data,
  readOnly = false,
  onEdit,
  showMedicalInfo = true,
  className
}: PatientDetailsCardProps) => {
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const age = calculateAge(new Date(data?.dateOfBirth));

  // Fetch additional patient stats
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['patient-stats', data?.id],
    queryFn: async () => {
      const { getPatientDashboardStatistics: getPatientStats } = await import('@/server/patient');
      return getPatientStats({ data: { id: data?.id } });
    },
    enabled: !!data?.id
  });

  const InfoRow = ({
    icon: Icon,
    label,
    value,
    className: rowClassName
  }: {
    icon: LucideIcon;
    label: string;
    value?: string | null;
    className?: string;
  }) => (
    <div className={cn('flex items-start gap-3', rowClassName)}>
      <Icon className='h-5 w-5 text-gray-400' />
      <div className='flex-1'>
        <p className='text-gray-500 text-sm'>{label}</p>
        <p className='font-medium text-base text-muted-foreground'>{value || 'N/A'}</p>
      </div>
    </div>
  );

  const MedicalBadge = ({
    label,
    value,
    icon: Icon,
    color
  }: {
    label: string;
    value?: string | null;
    icon: LucideIcon;
    color: string;
  }) => (
    <div className='flex items-center gap-2 rounded-lg border p-3'>
      <Icon className={cn('h-5 w-5', color)} />
      <div>
        <p className='text-gray-500 text-xs'>{label}</p>
        <p className='font-medium text-sm'>{value || 'None reported'}</p>
      </div>
    </div>
  );

  if (!data) {
    return (
      <Card className={cn('bg-white shadow-none', className)}>
        <CardContent className='py-8 text-center text-gray-500'>No patient data available</CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className={cn('bg-white shadow-none', className)}>
        <CardHeader className='relative'>
          <div className='flex items-start justify-between'>
            <CardTitle>Patient Details</CardTitle>
            {!readOnly && (
              <Button
                className='gap-2'
                onClick={() => (onEdit ? onEdit() : setIsEditDialogOpen(true))}
                size='sm'
                variant='ghost'
              >
                <Edit2 className='h-4 w-4' />
                Edit
              </Button>
            )}
          </div>

          <div className='mt-4 flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:text-left'>
            <div className='relative h-20 w-20 overflow-hidden rounded-full xl:h-24 xl:w-24'>
              <ProfileImage
                bgColor={data.colorCode ?? ''}
                className='h-full w-full'
                name={`${data.firstName} ${data.lastName}`}
                textClassName='text-2xl'
                url={data.img ?? ''}
              />
            </div>

            <div>
              <h2 className='font-semibold text-xl'>
                {data?.firstName} {data?.lastName}
              </h2>
              <p className='text-gray-500 text-sm'>
                {data?.email} • {data?.phone}
              </p>
              <div className='mt-1 flex flex-wrap gap-2'>
                <Badge
                  className='capitalize'
                  variant='secondary'
                >
                  {data?.gender?.toLowerCase()}
                </Badge>
                <Badge variant='outline'>Age: {age}</Badge>
                {data?.bloodGroup && (
                  <Badge
                    className='border-red-200 bg-red-50 text-red-700'
                    variant='outline'
                  >
                    Blood: {data.bloodGroup.replace('_', ' ')}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className='space-y-6'>
          {/* Basic Information Section */}
          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
            <InfoRow
              icon={Calendar}
              label='Date of Birth'
              value={format(new Date(data?.dateOfBirth), 'MMM d, yyyy')}
            />
            <InfoRow
              icon={Home}
              label='Address'
              value={data?.address}
            />
            <InfoRow
              icon={Mail}
              label='Email'
              value={data?.email}
            />
            <InfoRow
              icon={Phone}
              label='Phone'
              value={data?.phone}
            />
          </div>

          {/* Emergency Contact Section */}
          {(data?.emergencyContactName || data?.emergencyContactNumber) && (
            <div>
              <h3 className='mb-3 font-semibold text-gray-700 text-sm'>Emergency Contact</h3>
              <div className='grid grid-cols-1 gap-4 rounded-lg bg-gray-50 p-4 sm:grid-cols-2'>
                <InfoRow
                  className='gap-2'
                  icon={AlertCircle}
                  label='Contact Name'
                  value={data?.emergencyContactName}
                />
                <InfoRow
                  className='gap-2'
                  icon={Phone}
                  label='Contact Number'
                  value={data?.emergencyContactNumber}
                />
                {data?.relation && (
                  <InfoRow
                    className='gap-2'
                    icon={Heart}
                    label='Relation'
                    value={data?.relation}
                  />
                )}
              </div>
            </div>
          )}

          {/* Medical Information Section */}
          {showMedicalInfo && (
            <>
              <div>
                <h3 className='mb-3 font-semibold text-gray-700 text-sm'>Medical Information</h3>
                <div className='grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3'>
                  {data?.bloodGroup && (
                    <MedicalBadge
                      color='text-red-500'
                      icon={Droplet}
                      label='Blood Group'
                      value={data.bloodGroup.replace('_', ' ')}
                    />
                  )}
                  {data?.allergies && (
                    <MedicalBadge
                      color='text-orange-500'
                      icon={AlertCircle}
                      label='Allergies'
                      value={data.allergies}
                    />
                  )}
                  {data?.medicalConditions && (
                    <MedicalBadge
                      color='text-blue-500'
                      icon={Heart}
                      label='Medical Conditions'
                      value={data.medicalConditions}
                    />
                  )}
                  {data?.insuranceProvider && (
                    <MedicalBadge
                      color='text-green-500'
                      icon={Scale}
                      label='Insurance Provider'
                      value={data.insuranceProvider}
                    />
                  )}
                </div>
              </div>

              {/* Medical History */}
              {data?.medicalHistory && (
                <div>
                  <h3 className='mb-2 font-semibold text-gray-700 text-sm'>Medical History</h3>
                  <p className='text-gray-600 text-sm'>{data.medicalHistory}</p>
                </div>
              )}

              {/* Insurance Information */}
              {(data?.insuranceProvider || data?.insuranceNumber) && (
                <div>
                  <h3 className='mb-2 font-semibold text-gray-700 text-sm'>Insurance Information</h3>
                  <div className='grid grid-cols-1 gap-2 rounded-lg border p-3 sm:grid-cols-2'>
                    {data?.insuranceProvider && (
                      <div>
                        <p className='text-gray-500 text-xs'>Provider</p>
                        <p className='font-medium text-sm'>{data.insuranceProvider}</p>
                      </div>
                    )}
                    {data?.insuranceNumber && (
                      <div>
                        <p className='text-gray-500 text-xs'>Policy Number</p>
                        <p className='font-medium text-sm'>{data.insuranceNumber}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Patient Statistics */}
          {stats && !statsLoading && (
            <div className='grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4'>
              <div className='text-center'>
                <p className='font-bold text-2xl text-blue-600'>{stats.data?.totalAppointments || 0}</p>
                <p className='text-gray-500 text-xs'>Appointments</p>
              </div>
              <div className='text-center'>
                <p className='font-bold text-2xl text-green-600'>{stats.data?.last5Records?.length || 0}</p>
                <p className='text-gray-500 text-xs'>Medical Records</p>
              </div>
              <div className='text-center'>
                <p className='font-bold text-2xl text-purple-600'>{stats.data?.appointmentCounts?.SCHEDULED || 0}</p>
                <p className='text-gray-500 text-xs'>Scheduled</p>
              </div>
              <div className='text-center'>
                <p className='font-bold text-2xl text-orange-600'>{stats.data?.appointmentCounts?.CANCELLED || 0}</p>
                <p className='text-gray-500 text-xs'>Cancelled</p>
              </div>
            </div>
          )}

          {statsLoading && (
            <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
              {[1, 2, 3, 4].map(i => (
                <Skeleton
                  className='h-16 w-full'
                  key={i}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Patient Dialog */}
      <Dialog
        onOpenChange={setIsEditDialogOpen}
        open={isEditDialogOpen}
      >
        <DialogContent className='max-h-[90vh] max-w-4xl overflow-y-auto'>
          <PatientForm
            initialData={data}
            onSuccess={() => {
              setIsEditDialogOpen(false);
              onEdit?.();
            }}
            type='update'
          />
        </DialogContent>
      </Dialog>
    </>
  );
};

// Skeleton loader for patient details
export const PatientDetailsCardSkeleton = () => (
  <Card className='bg-white shadow-none'>
    <CardHeader>
      <Skeleton className='h-6 w-32' />
      <div className='mt-4 flex flex-col items-center gap-4 sm:flex-row'>
        <Skeleton className='h-20 w-20 rounded-full xl:h-24 xl:w-24' />
        <div className='flex-1 space-y-2 text-center sm:text-left'>
          <Skeleton className='h-6 w-48' />
          <Skeleton className='h-4 w-64' />
          <div className='flex gap-2'>
            <Skeleton className='h-5 w-16' />
            <Skeleton className='h-5 w-20' />
          </div>
        </div>
      </div>
    </CardHeader>
    <CardContent className='space-y-4'>
      <div className='grid grid-cols-2 gap-4'>
        {[1, 2, 3, 4].map(i => (
          <div
            className='flex gap-3'
            key={i}
          >
            <Skeleton className='h-5 w-5' />
            <div className='flex-1 space-y-1'>
              <Skeleton className='h-3 w-16' />
              <Skeleton className='h-4 w-32' />
            </div>
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
);
