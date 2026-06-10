// src/routes/record/billing/index.tsx
import { createFileRoute, useNavigate, useSearch } from '@tanstack/react-router';
import { format } from 'date-fns';
import { ReceiptText } from 'lucide-react';
import { z } from 'zod';

import { ActionDialog } from '@/components/action-dialog';
import { ViewAction } from '@/components/action-options';
import { Pagination } from '@/components/pagination';
import { ProfileImage } from '@/components/profile-image';
import { SearchInput } from '@/components/search-input';
import { Table } from '@/components/tables/table';
import { getSession } from '@/lib/auth/functions';
import { cn } from '@/lib/utils';
import { getPaymentRecordsFn } from '@/server/payments';

import type { Gender } from '../../../../types/interfaces';

const searchParamsSchema = z.object({
  p: z.number().optional().default(1),
  q: z.string().optional()
});

export const Route = createFileRoute('/(protected)/record/billing/')({
  validateSearch: searchParamsSchema,
  loaderDeps: ({ search }) => ({ search }),
  loader: async ({ deps }) => {
    const { p: page, q: searchQuery } = deps.search;
    const result = await getPaymentRecordsFn({
      data: { page: page || 1, limit: 10, search: searchQuery }
    });
    if (!result.success) {
      throw new Error(result.message || 'Failed to load payment records');
    }
    const session = await getSession();
    return {
      payments: result.data,
      totalRecords: result.totalRecords,
      totalPages: result.totalPages,
      currentPage: result.currentPage,
      isAdmin: session?.user?.role === 'ADMIN'
    };
  },
  component: BillingPage
});

function BillingPage() {
  const { payments, totalRecords, totalPages, currentPage, isAdmin } = Route.useLoaderData();
  const search = useSearch({ from: '/(protected)/record/billing/' });
  const navigate = useNavigate();

  const columns = [
    { header: 'RNO', key: 'id' },
    { header: 'Patient', key: 'info' },
    { header: 'Contact', key: 'phone', className: 'hidden md:table-cell' },
    { header: 'Bill Date', key: 'bill_date', className: 'hidden md:table-cell' },
    { header: 'Total', key: 'total', className: 'hidden xl:table-cell' },
    { header: 'Discount', key: 'discount', className: 'hidden xl:table-cell' },
    { header: 'Payable', key: 'payable', className: 'hidden xl:table-cell' },
    { header: 'Paid', key: 'paid', className: 'hidden xl:table-cell' },
    { header: 'Status', key: 'status', className: 'hidden xl:table-cell' },
    { header: 'Actions', key: 'action' }
  ];

  if (!payments || payments.length === 0) {
    return <div className='rounded-xl bg-white p-8 text-center text-gray-500'>No payment records found</div>;
  }

  const renderRow = (item: {
    patient: {
      id: string;
      firstName: string;
      lastName: string;
      gender: Gender;
      phone: string;
      email: string;
      img: string | null;
      colorCode: string | null;
    };
    totalAmount: number;
    discount: number;
    id: string | undefined;
    billDate: string | Date;
    amountPaid: number;
    status: string | undefined;
    appointmentId: string;
  }) => {
    const patient = item.patient;
    const name = `${patient.firstName} ${patient.lastName}`;
    const payable = item.totalAmount - item.discount;

    return (
      <tr
        className='border-gray-200 border-b text-sm even:bg-slate-50 hover:bg-slate-50'
        key={item.id}
      >
        <td># {item.id}</td>
        <td className='flex items-center gap-4 p-4'>
          <ProfileImage
            bgColor={patient.colorCode ?? undefined}
            name={name}
            textClassName='text-black'
            url={patient.img ?? undefined}
          />
          <div>
            <h3 className='uppercase'>{name}</h3>
            <span className='text-sm capitalize'>{patient.gender}</span>
          </div>
        </td>
        <td className='hidden md:table-cell'>{patient.phone}</td>
        <td className='hidden md:table-cell'>{format(new Date(item.billDate), 'yyyy-MM-dd')}</td>
        <td className='hidden xl:table-cell'>{item.totalAmount.toFixed(2)}</td>
        <td className='hidden xl:table-cell'>{item.discount.toFixed(2)}</td>
        <td className='hidden xl:table-cell'>{payable.toFixed(2)}</td>
        <td className='hidden xl:table-cell'>{item.amountPaid.toFixed(2)}</td>
        <td className='hidden xl:table-cell'>
          <span
            className={cn(
              item.status === 'UNPAID' ? 'text-red-600' : item.status === 'PAID' ? 'text-emerald-600' : 'text-gray-600'
            )}
          >
            {item.status}
          </span>
        </td>
        <td>
          <div className='flex items-center gap-2'>
            <ViewAction href={`/record/appointments/${item.appointmentId}?cat=bills`} />
            {isAdmin && (
              <ActionDialog
                deleteType='payment'
                id={item.id ?? ''}
                type='delete'
              />
            )}
          </div>
        </td>
      </tr>
    );
  };

  const handlePageChange = (page: number) => {
    navigate({
      to: '/record/billing',
      search: { ...search, p: page }
    });
  };

  return (
    <div className='rounded-xl bg-white px-3 py-6 2xl:px-6'>
      <div className='flex items-center justify-between'>
        <div className='hidden items-center gap-1 lg:flex'>
          <ReceiptText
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
          data={payments}
          renderRow={renderRow}
        />

        {totalPages && totalPages > 1 && (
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
