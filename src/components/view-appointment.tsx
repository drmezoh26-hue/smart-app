'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { Calendar, Clock, FileText, MapPin, Phone, Stethoscope } from 'lucide-react';
import { useEffect, useState } from 'react';

import { useSession } from '@/lib/auth/client';
import { getAppointmentById } from '@/server/appointment';
import { useAppointmentStore } from '@/store/appointment';

import { cn } from '../lib/utils';
import type { Appointment, Diagnosis, MedicalRecords, Payment } from '../types/interfaces';
import { calculateAge, formatDateTime } from '../utils';
import { AppointmentAction } from './appointment-action';
import { AppointmentStatusIndicator } from './appointment-status-indicator';
import { ProfileImage } from './profile-image';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from './ui/dialog';
import { Separator } from './ui/separator';
import { Skeleton } from './ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';

interface ViewAppointmentProps {
  id: string;
  trigger?: React.ReactNode;
  onOpenChange?: (open: boolean) => void;
}

export const ViewAppointment = ({ id, trigger, onOpenChange }: ViewAppointmentProps) => {
  const [open, setOpen] = useState(false);
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const { selectedAppointment, setSelectedAppointment, updateAppointmentInStore } = useAppointmentStore();

  const { data, isLoading, error } = useQuery({
    queryKey: ['appointment', id],
    queryFn: () => getAppointmentById({ data: { id: id } }),
    enabled: open
  });

  useEffect(() => {
    if (data?.data) {
      setSelectedAppointment(data as unknown as Appointment);
    }
  }, [data, setSelectedAppointment]);

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      setSelectedAppointment(null);
    }
    onOpenChange?.(newOpen);
  };

  const handleAppointmentUpdate = (updatedData: unknown) => {
    const data = updatedData as { success: boolean; data?: Appointment; message?: string };
    if (data.success && data.data) {
      updateAppointmentInStore(id, data.data);
      queryClient.invalidateQueries({ queryKey: ['appointment', id] });
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
    }
  };

  const userRole = session?.user?.role?.toLowerCase();
  const canPerformAction = userRole === 'admin' || selectedAppointment?.doctorId === session?.user?.id;

  return (
    <Dialog
      onOpenChange={handleOpenChange}
      open={open}
    >
      <DialogTrigger asChild>
        {trigger || (
          <Button
            className='flex items-center justify-center rounded-full bg-blue-500/10 px-1.5 py-1 text-blue-600 text-xs hover:underline md:text-sm'
            variant='outline'
          >
            View
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className='max-h-[95%] max-w-106.25 overflow-y-auto p-0 md:max-w-2xl 2xl:max-w-4xl'>
        {isLoading ? (
          <AppointmentDetailsSkeleton />
        ) : error ? (
          <div className='p-8 text-center text-red-500'>Failed to load appointment details</div>
        ) : selectedAppointment ? (
          <AppointmentDetails
            appointment={selectedAppointment}
            canPerformAction={canPerformAction}
            onAppointmentUpdate={handleAppointmentUpdate}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
};

// Skeleton Component
const AppointmentDetailsSkeleton = () => (
  <div className='space-y-6 p-6'>
    <div className='space-y-2'>
      <Skeleton className='h-6 w-48' />
      <Skeleton className='h-4 w-64' />
    </div>
    <div className='space-y-4'>
      <Skeleton className='h-32 w-full' />
      <Skeleton className='h-40 w-full' />
    </div>
  </div>
);

// Main Appointment Details Component
interface AppointmentDetailsProps {
  appointment: Appointment;
  canPerformAction: boolean;
  onAppointmentUpdate: (data: unknown) => void;
}

const AppointmentDetails = ({ appointment, canPerformAction, onAppointmentUpdate }: AppointmentDetailsProps) => {
  const [activeTab, setActiveTab] = useState('overview');

  const InfoRow = ({
    icon: Icon,
    label,
    value,
    className
  }: {
    icon: React.ElementType;
    label: string;
    value: React.ReactNode;
    className?: string;
  }) => (
    <div className={cn('flex items-start gap-3', className)}>
      <Icon className='mt-0.5 size-4 text-gray-400' />
      <div>
        <p className='text-gray-500 text-sm'>{label}</p>
        <p className='font-medium text-gray-900 text-sm'>{value || 'N/A'}</p>
      </div>
    </div>
  );

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className='space-y-4'>
      <h3 className='font-semibold text-gray-900 text-lg'>{title}</h3>
      <Separator />
      {children}
    </div>
  );

  return (
    <div className='flex h-full flex-col'>
      {/* Header with Status */}
      <div className='sticky top-0 z-10 rounded-t-lg bg-linear-to-r from-blue-600 to-blue-700 p-6 text-white'>
        <div className='flex items-start justify-between'>
          <div>
            <DialogTitle className='font-bold text-2xl'>Appointment Details</DialogTitle>
            <DialogDescription className='mt-1 text-blue-100'>
              Booked on {formatDateTime(appointment.createdAt?.toString())}
            </DialogDescription>
          </div>
          <Badge
            className={cn(
              'px-3 py-1 font-semibold text-sm',
              appointment.status === 'CANCELLED' && 'bg-red-100 text-red-700',
              appointment.status === 'SCHEDULED' && 'bg-green-100 text-green-700',
              appointment.status === 'COMPLETED' && 'bg-blue-100 text-blue-700',
              appointment.status === 'PENDING' && 'bg-yellow-100 text-yellow-700'
            )}
            variant='secondary'
          >
            {appointment.status}
          </Badge>
        </div>

        {/* Cancellation Notice */}
        {appointment.status === 'CANCELLED' && appointment.note && (
          <div className='mt-4 rounded-md bg-yellow-500/20 p-3'>
            <p className='font-semibold text-sm'>Cancellation Reason:</p>
            <p className='text-sm'>{appointment.note}</p>
          </div>
        )}
      </div>

      {/* Tabs Navigation */}
      <Tabs
        className='flex-1'
        onValueChange={setActiveTab}
        value={activeTab}
      >
        <TabsList className='mx-6 mt-4 grid w-full grid-cols-3'>
          <TabsTrigger value='overview'>Overview</TabsTrigger>
          <TabsTrigger value='medical'>Medical Info</TabsTrigger>
          <TabsTrigger value='actions'>Actions</TabsTrigger>
        </TabsList>

        <div className='p-6'>
          {/* Overview Tab */}
          <TabsContent
            className='space-y-6'
            value='overview'
          >
            <Section title='Patient Information'>
              <div className='flex flex-col gap-6 md:flex-row'>
                <div className='flex flex-1 gap-4'>
                  <ProfileImage
                    className='h-16 w-16'
                    name={`${appointment.patient?.firstName} ${appointment.patient?.lastName}`}
                    textClassName='text-xl'
                    url={appointment.patient?.img ?? ''}
                  />
                  <div className='space-y-1'>
                    <h4 className='font-semibold'>
                      {appointment.patient?.firstName} {appointment.patient?.lastName}
                    </h4>
                    <InfoRow
                      icon={Calendar}
                      label='Age'
                      value={calculateAge(appointment.patient?.dateOfBirth ?? new Date())}
                    />
                    <InfoRow
                      icon={Phone}
                      label='Phone'
                      value={appointment.patient?.phone}
                    />
                  </div>
                </div>
                <InfoRow
                  className='flex-1'
                  icon={MapPin}
                  label='Address'
                  value={appointment.patient?.address}
                />
              </div>
            </Section>

            <Section title='Appointment Details'>
              <div className='grid grid-cols-2 gap-4 md:grid-cols-3'>
                <InfoRow
                  icon={Calendar}
                  label='Date'
                  value={format(appointment.appointmentDate, 'MMM dd, yyyy')}
                />
                <InfoRow
                  icon={Clock}
                  label='Time'
                  value={appointment.time}
                />
                <InfoRow
                  icon={AppointmentStatusIndicator}
                  label='Status'
                  value={<AppointmentStatusIndicator status={appointment.status} />}
                />
              </div>
              {appointment.note && (
                <div className='mt-4 rounded-md bg-gray-50 p-3'>
                  <p className='font-semibold text-gray-700 text-sm'>Patient's Note:</p>
                  <p className='text-gray-600 text-sm'>{appointment.note}</p>
                </div>
              )}
            </Section>

            <Section title='Physician Information'>
              <div className='flex gap-4'>
                <ProfileImage
                  className='h-16 w-16'
                  name={appointment.doctor?.name ?? ''}
                  textClassName='text-xl'
                  url={appointment.doctor?.img ?? ''}
                />
                <div className='space-y-1'>
                  <h4 className='font-semibold'>{appointment.doctor?.name}</h4>
                  <p className='text-gray-600 text-sm capitalize'>{appointment.doctor?.specialization}</p>
                  <InfoRow
                    icon={Stethoscope}
                    label='License'
                    value={appointment.doctor?.licenseNumber}
                  />
                </div>
              </div>
            </Section>
          </TabsContent>

          {/* Medical Info Tab */}
          <TabsContent
            className='space-y-6'
            value='medical'
          >
            <Section title='Medical Records'>
              {appointment.medicalRecords && appointment.medicalRecords.length > 0 ? (
                appointment.medicalRecords.map((record: MedicalRecords & { diagnosis?: Diagnosis[] }) => (
                  <div
                    className='space-y-3 rounded-lg border p-4'
                    key={record.id}
                  >
                    <div className='flex items-center justify-between'>
                      <h4 className='font-semibold'>Visit on {format(new Date(record.createdAt), 'PPP')}</h4>
                      <Badge variant='outline'>Record #{record.id}</Badge>
                    </div>
                    {record.diagnosis && record.diagnosis.length > 0 && (
                      <div>
                        <p className='font-semibold text-sm'>Diagnosis:</p>
                        <ul className='list-inside list-disc text-gray-600 text-sm'>
                          {record.diagnosis.map((d: Diagnosis) => (
                            <li key={d.id}>{d.diagnosis}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {record.prescriptions && (
                      <div>
                        <p className='font-semibold text-sm'>Prescriptions:</p>
                        <p className='text-gray-600 text-sm'>{record.prescriptions}</p>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className='text-center text-gray-500'>No medical records found</div>
              )}
            </Section>
          </TabsContent>

          {/* Actions Tab */}
          <TabsContent
            className='space-y-6'
            value='actions'
          >
            {canPerformAction && appointment.status !== 'COMPLETED' ? (
              <Section title='Appointment Actions'>
                <AppointmentAction
                  id={appointment.id}
                  onSuccess={onAppointmentUpdate}
                  status={appointment.status}
                />
              </Section>
            ) : (
              <div className='rounded-lg bg-gray-50 p-6 text-center'>
                <FileText className='mx-auto h-12 w-12 text-gray-400' />
                <p className='mt-2 text-gray-500 text-sm'>
                  {!canPerformAction
                    ? "You don't have permission to modify this appointment"
                    : 'This appointment is completed and cannot be modified'}
                </p>
              </div>
            )}

            {/* Payment Information */}
            {appointment.payments && appointment.payments.length > 0 && (
              <Section title='Payment Information'>
                <div className='space-y-3'>
                  {appointment.payments.map((payment: Payment) => (
                    <div
                      className='flex items-center justify-between rounded-lg border p-3'
                      key={payment.id}
                    >
                      <div>
                        <p className='font-medium'>${payment.totalAmount}</p>
                        <p className='text-gray-500 text-sm'>
                          Paid: ${payment.amountPaid} • {payment.paymentMethod}
                        </p>
                      </div>
                      <Badge
                        variant={
                          payment.status === 'PAID'
                            ? 'default'
                            : payment.status === 'PART'
                              ? 'secondary'
                              : 'destructive'
                        }
                      >
                        {payment.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </Section>
            )}
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
};
