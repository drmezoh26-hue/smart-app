// src/routes/record/staffs/index.tsx
import { createFileRoute, useNavigate, useSearch } from '@tanstack/react-router';
import { format } from 'date-fns';
import { Users } from 'lucide-react';
import { z } from 'zod';

import { ActionDialog } from '@/components/action-dialog';
import { StaffForm } from '@/components/forms/staff-form';
import { Pagination } from '@/components/pagination';
import { ProfileImage } from '@/components/profile-image';
import { SearchInput } from '@/components/search-input';
import { Table } from '@/components/tables/table';
import { getSession } from '@/lib/auth/functions';
import { getAllStaff } from '@/server/staff';
import type { Staff } from '@/types/interfaces';

const searchParamsSchema = z.object({
  p: z.number().optional().default(1),
  q: z.string().optional()
});

export const Route = createFileRoute('/(protected)/record/staffs/')({
  validateSearch: searchParamsSchema,
  loaderDeps: ({ search }) => ({ search }),
  loader: async ({ deps }) => {
    const { p: page, q: searchQuery } = deps.search;
    const result = await getAllStaff({
      data: { page: page || 1, limit: 10, search: searchQuery }
    });
    if (!result.success) {
      throw new Error(result.message || 'Failed to load staff');
    }
    const session = await getSession();
    return {
      staff: result.data,
      totalRecords: result.totalRecords || 0,
      totalPages: result.totalPages || 0,
      currentPage: result.currentPage || 1,
      isAdmin: session?.user?.role === 'ADMIN'
    };
  },
  component: StaffListPage
});

function StaffListPage() {
  const { staff, totalRecords, totalPages, currentPage, isAdmin } = Route.useLoaderData();
  const search = useSearch({ from: '/(protected)/record/staffs/' });
  const navigate = useNavigate();

  const columns = [
    { header: 'Info', key: 'name' },
    { header: 'Role', key: 'role', className: 'hidden md:table-cell' },
    { header: 'Phone', key: 'contact', className: 'hidden md:table-cell' },
    { header: 'Email', key: 'email', className: 'hidden lg:table-cell' },
    { header: 'Joined Date', key: 'created_at', className: 'hidden xl:table-cell' },
    { header: 'Actions', key: 'action' }
  ];

  if (!staff || staff.length === 0) {
    return <div className='rounded-xl bg-white p-8 text-center text-gray-500'>No staff members found</div>;
  }

  const renderRow = (item: Staff) => (
    <tr
      className='border-gray-200 border-b text-sm even:bg-slate-50 hover:bg-slate-50'
      key={item.id}
    >
      <td className='flex items-center gap-4 p-4'>
        <ProfileImage
          bgColor={item?.colorCode ?? undefined}
          name={item?.name}
          textClassName='text-black'
          url={item?.img ?? undefined}
        />
        <div>
          <h3 className='uppercase'>{item?.name}</h3>
          <span className='text-sm capitalize'>{item?.phone || ''}</span>
        </div>
      </td>
      <td className='hidden md:table-cell'>{item?.role}</td>
      <td className='hidden md:table-cell'>{item?.phone}</td>
      <td className='hidden lg:table-cell'>{item?.email}</td>
      <td className='hidden xl:table-cell'>{format(new Date(item?.createdAt), 'yyyy-MM-dd')}</td>
      <td>
        <div className='flex items-center gap-2'>
          <ActionDialog
            data={{
              img: item.img ?? undefined,
              name: item.name,
              colorCode: item.colorCode ?? undefined,
              role: item.role,
              email: item.email,
              phone: item.phone,
              address: item.address ?? undefined,
              department: item.department ?? undefined,
              licenseNumber: item.licenseNumber ?? undefined
            }}
            id={item?.id}
            type='staff'
          />

          {isAdmin && (
            <ActionDialog
              deleteType='staff'
              id={item?.id}
              type='delete'
            />
          )}
        </div>
      </td>
    </tr>
  );

  const handlePageChange = (page: number) => {
    navigate({
      to: '/record/staffs',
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
          <span className='text-gray-600 text-sm xl:text-base'>total staffs</span>
        </div>

        <div className='flex w-full items-center justify-between gap-2 lg:w-fit lg:justify-start'>
          <SearchInput />
          {isAdmin && <StaffForm />}
        </div>
      </div>

      <div className='mt-4'>
        <Table
          columns={columns}
          data={staff}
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
