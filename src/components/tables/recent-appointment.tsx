'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { format } from 'date-fns';
import { toast } from 'sonner';

import type { Appointment } from '@/types/interfaces';

import { AppointmentStatusIndicator } from '../appointment-status-indicator';
import { ProfileImage } from '../profile-image';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { ViewAppointment } from '../view-appointment';
import { Table, type TableColumn } from './table';

interface DataProps {
  data: Appointment[];
  onRefresh?: () => void;
}

export const RecentAppointments = ({ data, onRefresh }: DataProps) => {
  const queryClient = useQueryClient();

  const columns: TableColumn<Appointment>[] = [
    {
      header: 'Patient Info',
      key: 'patient',
      sortable: true,
      cell: (_, row) => {
        const name = `${row.patient?.firstName} ${row.patient?.lastName}`;
        return (
          <div className='flex items-center gap-2 2xl:gap-4'>
            <ProfileImage
              bgColor={row.patient?.colorCode ?? undefined}
              className='bg-violet-600'
              name={name}
              url={row.patient?.img ?? undefined}
            />
            <div>
              <h3 className='font-medium text-sm uppercase md:text-base'>{name}</h3>
              <span className='text-gray-500 text-xs capitalize'>{row.patient?.gender?.toLowerCase()}</span>
            </div>
          </div>
        );
      }
    },
    {
      header: 'Date',
      key: 'appointment_date',
      sortable: true,
      cell: value => format(new Date(value), 'MMM dd, yyyy')
    },
    {
      header: 'Time',
      key: 'time',
      sortable: true
    },
    {
      header: 'Doctor',
      key: 'doctor',
      sortable: true,
      cell: (_, row) => {
        const doctor = row.doctor;
        if (!doctor) return 'N/A';
        return (
          <div className='flex items-center gap-2'>
            <ProfileImage
              bgColor={doctor?.colorCode ?? undefined}
              className='bg-blue-600'
              name={doctor?.name}
              textClassName='text-black font-medium'
              url={doctor?.img ?? undefined}
            />
            <div>
              <h3 className='font-medium text-sm uppercase'>{doctor?.name}</h3>
              <span className='text-gray-500 text-xs capitalize'>{doctor?.specialization}</span>
            </div>
          </div>
        );
      }
    },
    {
      header: 'Status',
      key: 'status',
      sortable: true,
      cell: value => <AppointmentStatusIndicator status={value} />
    },
    {
      header: 'Actions',
      key: 'actions',
      sortable: false,
      cell: (_, row) => (
        <div className='flex items-center gap-2'>
          <ViewAppointment id={row.id} />
          <Button
            asChild
            className='text-blue-600'
            size='sm'
            variant='ghost'
          >
            <Link
              params={{ id: row.id.toString() }}
              to='/record/appointments/$id'
            >
              Details
            </Link>
          </Button>
        </div>
      )
    }
  ];

  const handleRefresh = async () => {
    if (onRefresh) {
      await onRefresh();
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      toast.success('Appointments refreshed');
    }
  };

  return (
    <Card className='w-full'>
      <CardHeader className='flex flex-row items-center justify-between'>
        <div>
          <CardTitle className='font-semibold text-lg'>Recent Appointments</CardTitle>
          <p className='text-gray-500 text-sm'>Total: {data.length} appointments</p>
        </div>
        <div className='flex gap-2'>
          {onRefresh && (
            <Button
              onClick={handleRefresh}
              size='sm'
              variant='outline'
            >
              Refresh
            </Button>
          )}
          <Button
            asChild
            size='sm'
            variant='outline'
          >
            <Link to='/record/appointments'>View All</Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Table
          columns={columns}
          data={data}
          emptyMessage='No appointments found'
          onRowClick={row => {
            window.location.href = `/record/appointments/${row.id}`;
          }}
          pageSize={5}
          showPagination={true}
          showSearch={true}
        />
      </CardContent>
    </Card>
  );
};
