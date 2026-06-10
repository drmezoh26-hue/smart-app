'use client';

import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';

import { ActionDialog } from '@/components/action-dialog';
import { ViewAction } from '@/components/action-options';
import { Skeleton } from '@/components/ui/skeleton';
import { useSession } from '@/lib/auth/client';
import type { Payment } from '@/prisma/client';

import { Table, type TableColumn } from '../tables/table';

interface PaymentContainerProps {
  patientId: string;
}

export const PaymentContainer = ({ patientId }: PaymentContainerProps) => {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role?.toLowerCase() === 'admin';

  const { data, isLoading, error } = useQuery({
    queryKey: ['payments', patientId],
    queryFn: async () => {
      const { getPaymentsByPatient } = await import('@/server/payments');
      const response = await getPaymentsByPatient({ data: { patientId } });
      return response.data || [];
    },
    enabled: !!patientId
  });

  const columns: TableColumn<Payment>[] = [
    { header: 'No', key: 'id', sortable: true },
    {
      header: 'Bill Date',
      key: 'bill_date',
      sortable: true,
      cell: value => format(new Date(value), 'MMM d, yyyy')
    },
    {
      header: 'Payment Date',
      key: 'payment_date',
      sortable: true,
      cell: value => format(new Date(value), 'MMM d, yyyy')
    },
    {
      header: 'Total',
      key: 'totalAmount',
      sortable: true,
      cell: value => `$${Number.parseFloat(value).toFixed(2)}`
    },
    {
      header: 'Discount',
      key: 'discount',
      sortable: true,
      cell: value => `$${Number.parseFloat(value).toFixed(2)}`
    },
    {
      header: 'Paid',
      key: 'amountPaid',
      sortable: true,
      cell: value => `$${Number.parseFloat(value).toFixed(2)}`
    },
    {
      header: 'Actions',
      key: 'actions',
      sortable: false,
      cell: (_, row) => (
        <div className='flex items-center gap-2'>
          <ViewAction href={`/record/appointments/${row.appointmentId}?cat=bills`} />
          {isAdmin && (
            <ActionDialog
              deleteType='payment'
              id={row.id.toString()}
              type='delete'
            />
          )}
        </div>
      )
    }
  ];

  if (isLoading) {
    return (
      <div className='space-y-4'>
        <Skeleton className='h-8 w-full' />
        <Skeleton className='h-96 w-full' />
      </div>
    );
  }

  if (error) {
    return <div className='rounded-lg bg-red-50 p-4 text-center text-red-600'>Failed to load payment data</div>;
  }

  if (!data || data.length === 0) {
    return <div className='rounded-lg bg-gray-50 p-8 text-center text-gray-500'>No payment records found</div>;
  }

  return (
    <div className='rounded-xl bg-white p-2 md:p-4 2xl:p-6'>
      <div className='mb-4 flex items-center justify-between'>
        <div className='flex items-center gap-1'>
          <p className='font-semibold text-2xl'>{data.length}</p>
          <span className='text-gray-600 text-sm xl:text-base'>total {data.length === 1 ? 'record' : 'records'}</span>
        </div>
      </div>

      <Table
        columns={columns}
        data={data}
        pageSize={10}
        showPagination={true}
        showSearch={true}
      />
    </div>
  );
};
