// src/routes/record/patients/index.tsx
import { createFileRoute, Link, useNavigate, useSearch } from '@tanstack/react-router';
import { format } from 'date-fns';
import { UserPen, Users } from 'lucide-react';
import { z } from 'zod';

import { ActionDialog } from '@/components/action-dialog';
import { ActionOptions, ViewAction } from '@/components/action-options';
import { Pagination } from '@/components/pagination';
import { ProfileImage } from '@/components/profile-image';
import { SearchInput } from '@/components/search-input';
import { Table } from '@/components/tables/table';
import { Button } from '@/components/ui/button';
import { getSession } from '@/lib/auth/functions';
import { getAllPatients } from '@/server/patient';
import { calculateAge } from '@/utils';

type Patient = {
  id: string;
  firstName: string;
  lastName: string;
  gender: string;
  phone: string;
  email: string;
  address?: string | null;
  dateOfBirth: Date;
  img?: string | null;
  colorCode?: string | null;
  lastVisit?: Date | null;
  lastVisitStatus?: string | null;
  appointments?: Array<{
    status: string;
    appointmentDate: Date;
  }>;
};

const searchParamsSchema = z.object({
  p: z.number().optional().default(1),
  q: z.string().optional()
});

export const Route = createFileRoute('/(protected)/record/patients/')({
  validateSearch: searchParamsSchema,
  loaderDeps: ({ search }) => ({ search }),
  loader: async ({ deps }) => {
    const { p: page, q: searchQuery } = deps.search;
    const result = await getAllPatients({
      data: { page: page || 1, limit: 10, search: searchQuery }
    });
    if (!result.success) {
      throw new Error(result.error || 'Failed to load patients');
    }
    const session = await getSession();
    return {
      patients: result.data,
      totalRecords: result.pagination?.totalRecords || 0,
      totalPages: result.pagination?.totalPages || 0,
      currentPage: result.pagination?.currentPage || 1,
      isAdmin: session?.user?.role === 'ADMIN'
    };
  },
  component: PatientsListPage
});

function PatientsListPage() {
  const { patients, totalRecords, totalPages, currentPage, isAdmin } = Route.useLoaderData();
  const search = useSearch({ from: '/(protected)/record/patients/' });
  const navigate = useNavigate();

  const columns = [
    { header: 'Patient Name', key: 'name' },
    { header: 'Gender', key: 'gender', className: 'hidden md:table-cell' },
    { header: 'Phone', key: 'contact', className: 'hidden md:table-cell' },
    { header: 'Email', key: 'email', className: 'hidden lg:table-cell' },
    { header: 'Address', key: 'address', className: 'hidden xl:table-cell' },
    { header: 'Last Visit', key: 'created_at', className: 'hidden lg:table-cell' },
    { header: 'Last Treatment', key: 'treatment', className: 'hidden 2xl:table-cell' },
    { header: 'Actions', key: 'action' }
  ];

  if (!patients || patients.length === 0) {
    return <div className='rounded-xl bg-white p-8 text-center text-gray-500'>No patients found</div>;
  }

  const renderRow = (item: Patient) => {
    const name = `${item?.firstName} ${item?.lastName}`;

    return (
      <tr
        className='border-gray-200 border-b text-sm even:bg-slate-50 hover:bg-slate-50'
        key={item.id}
      >
        <td className='flex items-center gap-4 p-4'>
          <ProfileImage
            bgColor={item?.colorCode ?? undefined}
            name={name}
            textClassName='text-black'
            url={item?.img ?? undefined}
          />
          <div>
            <h3 className='uppercase'>{name}</h3>
            <span className='text-sm capitalize'>{calculateAge(new Date(item?.dateOfBirth))}</span>
          </div>
        </td>

        <td className='hidden md:table-cell'>{item?.gender}</td>
        <td className='hidden md:table-cell'>{item?.phone}</td>
        <td className='hidden lg:table-cell'>{item?.email}</td>
        <td className='hidden xl:table-cell'>{item?.address}</td>

        <td className='hidden xl:table-cell'>
          {item.lastVisit ? (
            format(new Date(item.lastVisit), 'yyyy-MM-dd HH:mm:ss')
          ) : (
            <span className='text-gray-400 italic'>No last visit</span>
          )}
        </td>

        <td className='hidden xl:table-cell'>
          <span className='text-gray-400 italic'>-</span>
        </td>

        <td>
          <div className='flex items-center gap-2'>
            <ViewAction href={`/patient/${item?.id}`} />

            <ActionOptions>
              <div className='space-y-3'>
                <Button
                  asChild
                  className='font-light text-xs'
                  variant='ghost'
                >
                  <Link to='/patient/registration'>
                    <UserPen size={16} />
                    Edit
                  </Link>
                </Button>

                {isAdmin && (
                  <ActionDialog
                    deleteType='patient'
                    id={item.id}
                    type='delete'
                  />
                )}
              </div>
            </ActionOptions>
          </div>
        </td>
      </tr>
    );
  };

  const handlePageChange = (page: number) => {
    navigate({
      to: '/record/patients',
      search: { ...search, p: page }
    });
  };

  return (
    <div className='rounded-xl bg-white px-3 py-6 2xl:px-6'>
      <div className='flex items-center justify-between'>
        <div className='hidden items-center gap-1 lg:flex'>
          <Users
            className='text-gray-500'
            size={20}
          />
          <p className='font-semibold text-2xl'>{totalRecords}</p>
          <span className='text-gray-600 text-sm xl:text-base'>total patients</span>
        </div>

        <div className='flex w-full items-center justify-between gap-2 lg:w-fit lg:justify-start'>
          <SearchInput />
        </div>
      </div>

      <div className='mt-4'>
        <Table
          columns={columns}
          data={patients}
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
