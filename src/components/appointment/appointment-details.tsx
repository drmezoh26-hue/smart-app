'use client';

import { format } from 'date-fns';
import { FileText } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

import { SmallCard } from '../small-card';

interface AppointmentDetailsProps {
  id: number | string;
  patientId?: string;
  appointmentDate?: Date;
  time?: string;
  notes?: string;
  status?: string;
  doctorName?: string;
  patientName?: string;
}

export const AppointmentDetails = ({
  id,
  appointmentDate,
  time,
  notes,
  status,
  doctorName,
  patientName
}: AppointmentDetailsProps) => {
  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'SCHEDULED':
        return 'bg-green-100 text-green-700';
      case 'COMPLETED':
        return 'bg-blue-100 text-blue-700';
      case 'CANCELLED':
        return 'bg-red-100 text-red-700';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <Card className='shadow-none'>
      <CardHeader className='flex flex-row items-center justify-between'>
        <CardTitle>Appointment Information</CardTitle>
        {status && (
          <Badge
            className={getStatusColor(status)}
            variant='secondary'
          >
            {status}
          </Badge>
        )}
      </CardHeader>

      <CardContent className='space-y-6'>
        <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          <SmallCard
            label='Appointment #'
            value={`# ${id}`}
          />

          {appointmentDate && (
            <SmallCard
              label='Date'
              value={format(new Date(appointmentDate), 'MMM dd, yyyy')}
            />
          )}

          {time && (
            <SmallCard
              label='Time'
              value={time}
            />
          )}
        </div>

        {(patientName || doctorName) && (
          <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
            {patientName && (
              <SmallCard
                label='Patient'
                value={patientName}
              />
            )}
            {doctorName && (
              <SmallCard
                label='Doctor'
                value={doctorName}
              />
            )}
          </div>
        )}

        <div>
          <div className='mb-2 flex items-center gap-2'>
            <FileText className='h-4 w-4 text-gray-500' />
            <span className='font-medium text-sm'>Additional Notes</span>
          </div>
          <p className='text-gray-500 text-sm'>{notes || 'No notes provided'}</p>
        </div>
      </CardContent>
    </Card>
  );
};

// Skeleton loader
export const AppointmentDetailsSkeleton = () => (
  <Card className='shadow-none'>
    <CardHeader>
      <Skeleton className='h-6 w-48' />
    </CardHeader>
    <CardContent className='space-y-4'>
      <div className='grid grid-cols-3 gap-4'>
        <Skeleton className='h-16 w-full' />
        <Skeleton className='h-16 w-full' />
        <Skeleton className='h-16 w-full' />
      </div>
      <Skeleton className='h-20 w-full' />
    </CardContent>
  </Card>
);

// Server component for fetching appointment data
export async function AppointmentDetailsServer({ id }: { id: string | number }) {
  const { getAppointmentById } = await import('@/server/appointment');
  const result = await getAppointmentById({ data: { id: Number(id) } });

  if (!result.success || !result.data) {
    return <div className='text-center text-red-500'>Failed to load appointment details</div>;
  }

  const appointment = result.data;
  return (
    <AppointmentDetails
      appointmentDate={appointment.appointmentDate}
      doctorName={appointment.doctor?.name}
      id={appointment.id}
      notes={appointment.note ?? ''}
      patientName={appointment.patient ? `${appointment.patient.firstName} ${appointment.patient.lastName}` : undefined}
      status={appointment.status}
      time={appointment.time}
    />
  );
}
