// src/routes/record/users/index.tsx
import { createFileRoute } from '@tanstack/react-router';
import { format } from 'date-fns';
import { BriefcaseBusiness } from 'lucide-react';

import { Table } from '@/components/tables/table';
import db from '@/lib/db';

export const Route = createFileRoute('/(protected)/record/users/')({
  loader: async () => {
    const users = await db.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        emailVerified: true
      }
    });
    return { users, totalCount: users.length };
  },
  component: UsersPage
});

function UsersPage() {
  const { users, totalCount } = Route.useLoaderData();

  const columns = [
    { header: 'User ID', key: 'id', className: 'hidden lg:table-cell' },
    { header: 'Name', key: 'name' },
    { header: 'Email', key: 'email', className: 'hidden md:table-cell' },
    { header: 'Role', key: 'role' },
    { header: 'Status', key: 'status' },
    { header: 'Created At', key: 'created_at', className: 'hidden xl:table-cell' }
  ];

  if (!users || users.length === 0) {
    return <div className='rounded-xl bg-white p-8 text-center text-gray-500'>No users found</div>;
  }

  const renderRow = (item: {
    id: string | undefined;
    name: string | undefined;
    email: string | undefined;
    role: string | null;
    emailVerified: boolean;
    createdAt: string | Date;
  }) => (
    <tr
      className='border-gray-200 border-b text-base even:bg-slate-50 hover:bg-slate-50'
      key={item.id}
    >
      <td className='hidden items-center lg:table-cell'>{item?.id}</td>
      <td className='py-2 xl:py-4'>{item?.name}</td>
      <td className='table-cell'>{item?.email}</td>
      <td className='table-cell capitalize'>{item?.role?.toLowerCase() || 'user'}</td>
      <td className='hidden capitalize md:table-cell'>{item?.emailVerified ? 'Active' : 'Pending'}</td>
      <td className='hidden capitalize md:table-cell'>{format(new Date(item?.createdAt), 'yyyy-MM-dd h:mm:ss')}</td>
    </tr>
  );

  return (
    <div className='rounded-xl bg-white p-2 md:p-4 2xl:p-6'>
      <div className='flex items-center justify-between'>
        <div className='hidden items-center gap-1 lg:flex'>
          <BriefcaseBusiness
            className='text-gray-500'
            size={20}
          />
          <p className='font-semibold text-2xl'>{totalCount}</p>
          <span className='text-gray-600 text-sm xl:text-base'>total users</span>
        </div>
      </div>

      <div className='mt-4'>
        <Table
          columns={columns}
          data={users}
          renderRow={renderRow}
        />
      </div>
    </div>
  );
}
