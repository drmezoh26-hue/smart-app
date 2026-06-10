// src/routes/record/appointments/index.tsx
import { createFileRoute, useNavigate, useSearch } from '@tanstack/react-router';
import { format } from 'date-fns';
import { BriefcaseBusiness } from 'lucide-react';
import { z } from 'zod';

import { AppointmentActionOptions } from '@/components/appointment-actions';
import { AppointmentContainer } from '@/components/appointment-container';
import { AppointmentStatusIndicator } from '@/components/appointment-status-indicator';
import { Pagination } from '@/components/pagination';
import { ProfileImage } from '@/components/profile-image';
import { SearchInput } from '@/components/search-input';
import { Table } from '@/components/tables/table';
import { ViewAppointment } from '@/components/view-appointment';
import { getSession } from '@/lib/auth/functions';
import { getAppointments } from '@/server/appointment';
import type { Appointment } from '@/types/interfaces';

const searchParamsSchema = z.object({
  p: z.number().optional().default(1),
  q: z.string().optional(),
  id: z.string().optional()
});

export const Route = createFileRoute('/(protected)/record/appointments/')({
  validateSearch: searchParamsSchema,
  beforeLoad: async () => {
    const session = await getSession();
    if (!session) {
      throw new Error('Unauthorized');
    }
  },
  loaderDeps: ({ search }) => ({ search }),
  loader: async ({ deps }) => {
    const session = await getSession();
    const userRole = session?.user?.role?.toLowerCase();
    const userId = session?.user?.id;
    const { p: page, q: searchQuery, id } = deps.search;

    let queryId: string | undefined;

    if (userRole === 'admin' || (['doctor', 'nurse'].includes(userRole || '') && id)) {
      queryId = id;
    } else if (userRole === 'doctor' || userRole === 'patient') {
      queryId = userId ?? undefined;
    }

    const result = await getAppointments({
      data: {
        page: page || 1,
        limit: 10,
        search: searchQuery,
        id: queryId
      }
    });

    if (!result.success) {
      throw new Error(result.message || 'Failed to load appointments');
    }

    return {
      appointments: result.data as unknown as Appointment[],
      pagination: result.pagination,
      userRole,
      userId
    };
  },
  component: AppointmentsPage
});

function AppointmentsPage() {
  const { appointments, pagination, userRole, userId } = Route.useLoaderData();
  const search = useSearch({ from: '/(protected)/record/appointments/' });
  const navigate = useNavigate();

  const columns = [
    { header: 'Info', key: 'name' },
    { header: 'Date', key: 'appointment_date', className: 'hidden md:table-cell' },
    { header: 'Time', key: 'time', className: 'hidden md:table-cell' },
    { header: 'Doctor', key: 'doctor', className: 'hidden md:table-cell' },
    { header: 'Status', key: 'status', className: 'hidden xl:table-cell' },
    { header: 'Actions', key: 'action' }
  ];

  const isPatient = userRole === 'patient';

  const renderRow = (item: Appointment) => {
    const patientName = `${item.patient?.firstName ?? ''} ${item.patient?.lastName ?? ''}`;

    return (
      <tr
        className='border-gray-200 border-b text-sm even:bg-slate-50 hover:bg-slate-50'
        key={item.id}
      >
        <td className='flex items-center gap-2 py-2 md:gap-4 xl:py-4'>
          <ProfileImage
            bgColor={item.patient?.colorCode ?? '#ccc'}
            name={patientName}
            url={item.patient?.img ?? ''}
          />
          <div>
            <h3 className='font-semibold uppercase'>{patientName}</h3>
            <span className='text-xs capitalize md:text-sm'>{item.patient?.gender?.toLowerCase() ?? 'unknown'}</span>
          </div>
        </td>

        <td className='hidden md:table-cell'>{format(new Date(item.appointmentDate), 'yyyy-MM-dd')}</td>

        <td className='hidden md:table-cell'>{item.time}</td>

        <td className='hidden md:table-cell'>
          <div className='flex items-center gap-2 md:gap-4'>
            <ProfileImage
              bgColor={item.doctor?.colorCode ?? '#ccc'}
              name={item.doctor?.name ?? 'Unknown'}
              textClassName='text-black'
              url={item.doctor?.img ?? ''}
            />
            <div>
              <h3 className='font-semibold uppercase'>{item.doctor?.name ?? 'Unknown'}</h3>
              <span className='text-xs capitalize md:text-sm'>{item.doctor?.specialization ?? 'N/A'}</span>
            </div>
          </div>
        </td>

        <td className='hidden xl:table-cell'>
          <AppointmentStatusIndicator status={item.status} />
        </td>

        <td>
          <div className='flex items-center gap-2'>
            <ViewAppointment id={item.id.toString()} />
            <AppointmentActionOptions
              appointmentId={item.id}
              doctorId={item.doctorId}
              patientId={item.patientId}
              status={item.status}
              userId={userId ?? ''}
            />
          </div>
        </td>
      </tr>
    );
  };

  const handlePageChange = (page: number) => {
    navigate({
      to: '/record/appointments',
      search: { ...search, p: page }
    });
  };

  return (
    <div className='rounded-xl bg-white p-2 md:p-4 2xl:p-6'>
      <div className='flex items-center justify-between'>
        <div className='hidden items-center gap-1 lg:flex'>
          <BriefcaseBusiness
            className='text-gray-500'
            size={20}
          />
          <p className='font-semibold text-2xl'>{pagination?.totalRecords || 0}</p>
          <span className='text-gray-600 text-sm xl:text-base'>total appointments</span>
        </div>

        <div className='flex w-full items-center justify-between gap-2 lg:w-fit lg:justify-start'>
          <SearchInput />
          {isPatient && userId && <AppointmentContainer id={userId} />}
        </div>
      </div>

      <div className='mt-6'>
        <Table
          columns={columns}
          data={appointments || []}
          renderRow={renderRow}
        />

        {appointments && appointments.length > 0 && pagination && (
          <Pagination
            currentPage={pagination.currentPage}
            limit={10}
            onPageChange={handlePageChange}
            totalPages={pagination.totalPages}
            totalRecords={pagination.totalRecords}
          />
        )}
      </div>
    </div>
  );
}
