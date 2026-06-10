// src/routes/record/medical-records/index.tsx
import { createFileRoute, useNavigate, useSearch } from '@tanstack/react-router';
import { format } from 'date-fns';
import { BriefcaseBusiness } from 'lucide-react';
import { z } from 'zod';

import { ViewAction } from '@/components/action-options';
import { Pagination } from '@/components/pagination';
import { ProfileImage } from '@/components/profile-image';
import { SearchInput } from '@/components/search-input';
import { Table } from '@/components/tables/table';
import { getMedicalRecords } from '@/server/medical-record';
import type { Diagnosis, LabTest } from '@/types/interfaces';

interface MedicalRecordItem {
  id: number;
  appointmentId: number;
  createdAt: string;
  doctorId: string;
  patient?: { firstName: string; lastName: string; colorCode?: string; img?: string; gender?: string };
  diagnosis?: Diagnosis[];
  labTest?: LabTest[];
}

const searchParamsSchema = z.object({
  p: z.number().optional().default(1),
  q: z.string().optional()
});

export const Route = createFileRoute('/(protected)/record/medical-records/')({
  validateSearch: searchParamsSchema,
  loaderDeps: ({ search }) => ({ search }),
  loader: async ({ deps }) => {
    const { p: page, q: searchQuery } = deps.search;
    const result = await getMedicalRecords({
      data: { page: page || 1, limit: 10, search: searchQuery }
    });
    if (!result.success) {
      throw new Error(result.error || 'Failed to load medical records');
    }
    return {
      records: result.data as unknown as MedicalRecordItem[],
      totalRecords: result.pagination?.totalRecords || 0,
      totalPages: result.pagination?.totalPages || 0,
      currentPage: result.pagination?.currentPage || 1
    };
  },
  component: MedicalRecordsPage
});

function MedicalRecordsPage() {
  const { records, totalRecords, totalPages, currentPage } = Route.useLoaderData();
  const search = useSearch({ from: '/(protected)/record/medical-records/' });
  const navigate = useNavigate();

  const columns = [
    { header: 'No', key: 'no' },
    { header: 'Info', key: 'name' },
    { header: 'Date & Time', key: 'medical_date', className: 'hidden md:table-cell' },
    { header: 'Doctor', key: 'doctor', className: 'hidden 2xl:table-cell' },
    { header: 'Diagnosis', key: 'diagnosis', className: 'hidden lg:table-cell' },
    { header: 'Lab Test', key: 'labTest', className: 'hidden xl:table-cell' },
    { header: 'Action', key: 'action' }
  ];

  if (!records || records.length === 0) {
    return <div className='rounded-xl bg-white p-8 text-center text-gray-500'>No medical records found</div>;
  }

  const renderRow = (item: MedicalRecordItem) => {
    const patient = item.patient;
    const name = `${patient?.firstName ?? ''} ${patient?.lastName ?? ''}`;

    return (
      <tr
        className='border-gray-200 border-b text-sm even:bg-slate-50 hover:bg-slate-50'
        key={item.id}
      >
        <td className='flex items-center gap-4 p-4'>
          <ProfileImage
            bgColor={patient?.colorCode ?? '#ccc'}
            name={name}
            textClassName='text-black'
            url={patient?.img ?? ''}
          />
          <div>
            <h3 className='uppercase'>{name}</h3>
            <span className='text-sm capitalize'>{patient?.gender ?? 'Unknown'}</span>
          </div>
        </td>

        <td className='hidden md:table-cell'>
          {item.createdAt ? format(new Date(item.createdAt), 'yyyy-MM-dd HH:mm:ss') : 'N/A'}
        </td>

        <td className='hidden 2xl:table-cell'>{item.doctorId}</td>

        <td className='hidden lg:table-cell'>
          {item.diagnosis && item.diagnosis.length > 0 ? (
            <span>{item.diagnosis.length}</span>
          ) : (
            <span className='text-gray-400 italic'>No diagnosis</span>
          )}
        </td>

        <td className='hidden xl:table-cell'>
          {item.labTest && item.labTest.length > 0 ? (
            <span>{item.labTest.length}</span>
          ) : (
            <span className='text-gray-400 italic'>No lab test</span>
          )}
        </td>

        <td>
          <ViewAction href={`/record/appointments/${item.appointmentId}`} />
        </td>
      </tr>
    );
  };

  const handlePageChange = (page: number) => {
    navigate({
      to: '/record/medical-records',
      search: { ...search, p: page }
    });
  };

  return (
    <div className='rounded-xl bg-white px-3 py-6 2xl:px-6'>
      <div className='flex items-center justify-between'>
        <div className='hidden items-center gap-1 lg:flex'>
          <BriefcaseBusiness
            className='text-gray-500'
            size={20}
          />
          <p className='font-semibold text-2xl'>{totalRecords}</p>
          <span className='text-gray-600 text-sm xl:text-base'>total records</span>
        </div>

        <div className='flex w-full items-center justify-between gap-2 lg:w-fit lg:justify-start'>
          <SearchInput />
        </div>
      </div>

      <div className='mt-4'>
        <Table
          columns={columns}
          data={records}
          renderRow={renderRow}
        />

        {totalPages > 1 && (
          <Pagination
            currentPage={currentPage}
            limit={10}
            onPageChange={handlePageChange}
            totalPages={totalPages}
            totalRecords={totalRecords}
          />
        )}
      </div>
    </div>
  );
}
