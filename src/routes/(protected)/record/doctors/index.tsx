// src/routes/(protected)/record/doctors/index.tsx
import { usePowerSync } from '@powersync/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, useNavigate, useSearch } from '@tanstack/react-router';
import { useSelector } from '@tanstack/react-store';
import { format } from 'date-fns';
import { Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { z } from 'zod';

import { ActionDialog } from '@/components/action-dialog';
import { ViewAction } from '@/components/action-options';
import { DoctorForm } from '@/components/forms/doctor-form';
import { Pagination } from '@/components/pagination';
import { ProfileImage } from '@/components/profile-image';
import { SearchInput } from '@/components/search-input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { getSession } from '@/lib/auth/functions';
import { syncToPowerSync } from '@/lib/powersync/sync';
import { getAllDoctors } from '@/server/doctor';
import { doctorStore, setDoctors, setLoading, setPagination } from '@/store/doctor.store';
import type { DoctorWithDetails } from '@/types/data-types';

import type { Doctor } from '../../../../types/interfaces';

// Search params schema
const searchParamsSchema = z.object({
  p: z.number().optional().default(1),
  q: z.string().optional(),
  limit: z.number().optional().default(10)
});

export const Route = createFileRoute('/(protected)/record/doctors/')({
  validateSearch: searchParamsSchema,
  loaderDeps: ({ search }) => ({ search }),
  loader: async ({ deps }) => {
    const { p: page, q: searchQuery, limit } = deps.search;
    const session = await getSession();
    const isAdmin = session?.user?.role === 'ADMIN';

    const result = await getAllDoctors({
      data: {
        page: page || 1,
        limit: limit || 10,
        search: searchQuery
      }
    });

    if (!result.success) {
      throw new Error(result.error || 'Failed to load doctors');
    }

    // Initialize store with loaded data
    setDoctors((result.data as unknown as DoctorWithDetails[]) || []);
    setPagination({
      page: result?.currentPage || 1,
      totalPages: result?.totalPages || 1,
      totalRecords: result?.totalRecords || 0,
      limit: limit || 10
    });

    return {
      doctors: result.data,
      totalRecords: result?.totalRecords || 0,
      totalPages: result?.totalPages || 0,
      currentPage: result?.currentPage || 1,
      isAdmin
    };
  },
  component: DoctorsListPage
});

function DoctorsListPage() {
  const navigate = useNavigate();
  const search = useSearch({ from: '/(protected)/record/doctors/' });
  const queryClient = useQueryClient();
  const { isAdmin } = Route.useLoaderData();
  const powerSync = usePowerSync();
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  // Get state from store
  const storeState = useSelector(doctorStore, state => state);
  const { doctors, pagination, isLoading, error } = storeState;

  // Check online status
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Sync doctors to PowerSync when online
  useEffect(() => {
    if (!isOffline && powerSync && doctors.length > 0) {
      const syncDoctors = async () => {
        for (const doctor of doctors) {
          await syncToPowerSync('doctors', doctor, 'PUT');
        }
      };
      syncDoctors().catch(console.error);
    }
  }, [doctors, isOffline, powerSync]);

  // Real-time query for updates (optional)
  const { refetch } = useQuery({
    queryKey: ['doctors', search.p, search.q],
    queryFn: async () => {
      const result = await getAllDoctors({
        data: {
          page: search.p || 1,
          limit: search.limit || 10,
          search: search.q
        }
      });
      if (result.success) {
        setDoctors((result.data as unknown as Doctor[]) || []);
        setPagination({
          page: result?.currentPage || 1,
          totalPages: result?.totalPages || 1,
          totalRecords: result?.totalRecords || 0,
          limit: search.limit || 10
        });
      }
      return result;
    },
    refetchInterval: isOffline ? undefined : 30000, // Refetch every 30 seconds when online
    enabled: !isOffline
  });

  const columns = [
    { header: 'Info', key: 'name', sortable: true },
    { header: 'License #', key: 'license', className: 'hidden md:table-cell', sortable: true },
    { header: 'Phone', key: 'contact', className: 'hidden md:table-cell', sortable: true },
    { header: 'Email', key: 'email', className: 'hidden lg:table-cell', sortable: true },
    { header: 'Joined Date', key: 'created_at', className: 'hidden xl:table-cell', sortable: true },
    { header: 'Status', key: 'status', className: 'hidden 2xl:table-cell', sortable: true },
    { header: 'Actions', key: 'action' }
  ];

  const handlePageChange = (page: number) => {
    setPagination({ page: page });
    navigate({
      to: '/record/doctors',
      search: { ...search, p: page }
    });
  };

  const handleSearch = (query: string) => {
    setLoading(true);
    navigate({
      to: '/record/doctors',
      search: { ...search, q: query || undefined, p: 1 }
    }).finally(() => setLoading(false));
  };

  const handleDoctorDeleted = () => {
    // Invalidate and refetch
    queryClient.invalidateQueries({ queryKey: ['doctors'] });
    refetch();
    toast.success('Doctor deleted', { description: 'The doctor has been successfully removed.' });
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { color: string; label: string }> = {
      Available: { color: 'bg-green-100 text-green-700', label: 'Available' },
      Busy: { color: 'bg-yellow-100 text-yellow-700', label: 'Busy' },
      'On Leave': { color: 'bg-red-100 text-red-700', label: 'On Leave' },
      Inactive: { color: 'bg-gray-100 text-gray-700', label: 'Inactive' }
    };
    const { color, label } = statusMap[status] || statusMap.Inactive;
    return <span className={`rounded-full px-2 py-1 font-medium text-xs ${color}`}>{label}</span>;
  };

  if (isLoading && doctors.length === 0) {
    return (
      <div className='space-y-4'>
        <div className='flex items-center justify-between'>
          <div className='h-8 w-32 animate-pulse rounded bg-gray-200' />
          <div className='flex gap-2'>
            <div className='h-10 w-64 animate-pulse rounded bg-gray-200' />
            <div className='h-10 w-32 animate-pulse rounded bg-gray-200' />
          </div>
        </div>
        <div className='rounded-xl border bg-white'>
          <div className='space-y-2 p-4'>
            {[1, 2, 3, 4, 5].map(i => (
              <div
                className='flex animate-pulse gap-4'
                key={i}
              >
                <div className='h-12 w-12 rounded-full bg-gray-200' />
                <div className='flex-1 space-y-2'>
                  <div className='h-4 w-32 rounded bg-gray-200' />
                  <div className='h-3 w-48 rounded bg-gray-200' />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error && doctors.length === 0) {
    return (
      <div className='rounded-xl bg-red-50 p-8 text-center'>
        <p className='text-red-600'>Failed to load doctors. Please try again.</p>
        <button
          className='mt-4 rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700'
          onClick={() => refetch()}
          type='button'
        >
          Retry
        </button>
      </div>
    );
  }

  if (!doctors || doctors.length === 0) {
    return (
      <div className='rounded-xl bg-white p-8 text-center text-gray-500'>
        <Users className='mx-auto h-12 w-12 text-gray-400' />
        <h3 className='mt-2 font-semibold text-lg'>No doctors found</h3>
        <p className='mt-1 text-sm'>Get started by adding your first doctor.</p>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className='rounded-xl bg-white px-3 py-6 shadow-sm 2xl:px-6'>
        {/* Header */}
        <div className='mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
          <div className='flex items-center gap-3'>
            <div className='rounded-lg bg-blue-50 p-2'>
              <Users className='h-5 w-5 text-blue-600' />
            </div>
            <div>
              <h1 className='font-semibold text-2xl text-gray-900'>Doctors</h1>
              <p className='text-gray-500 text-sm'>Manage physician and specialist information</p>
            </div>
          </div>

          <div className='flex flex-col gap-2 sm:flex-row sm:items-center'>
            <div className='w-full sm:w-80'>
              <SearchInput
                debounceMs={500}
                onSearch={handleSearch}
                placeholder='Search by name, specialization, email...'
              />
            </div>
            {isAdmin && <DoctorForm />}
          </div>
        </div>

        {/* Offline Indicator */}
        {isOffline && (
          <div className='mb-4 rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800'>
            <span className='font-medium'>Offline Mode:</span> You are viewing cached data. Changes will sync when
            you're back online.
          </div>
        )}

        {/* Total Records Badge */}
        <div className='mb-4 flex items-center justify-between'>
          <div className='flex items-center gap-2'>
            <span className='text-gray-500 text-sm'>Total:</span>
            <span className='font-semibold text-gray-900'>{pagination.totalRecords}</span>
            <span className='text-gray-500 text-sm'>doctors</span>
          </div>
          {isLoading && (
            <div className='flex items-center gap-2'>
              <div className='h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent' />
              <span className='text-gray-500 text-sm'>Updating...</span>
            </div>
          )}
        </div>

        {/* Table */}
        <div className='overflow-x-auto'>
          <Table>
            <TableHeader>
              <TableRow className='bg-gray-50'>
                {columns.map(col => (
                  <TableHead
                    className={col.className}
                    key={col.key}
                  >
                    {col.header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {doctors.map((doctor: Doctor) => (
                <TableRow
                  className='cursor-pointer transition-colors hover:bg-gray-50'
                  key={doctor.id}
                  onClick={() => {
                    navigate({
                      to: '/record/doctors/$id',
                      params: { id: doctor.id }
                    });
                  }}
                >
                  <TableCell>
                    <div className='flex items-center gap-3'>
                      <ProfileImage
                        bgColor={doctor.colorCode ?? undefined}
                        className='h-10 w-10'
                        name={doctor.name}
                        textClassName='text-sm font-medium text-gray-900'
                        url={doctor.img ?? undefined}
                      />
                      <div>
                        <p className='font-medium text-gray-900'>{doctor.name}</p>
                        <p className='text-gray-500 text-sm capitalize'>{doctor.specialization}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className='hidden md:table-cell'>
                    <Tooltip>
                      <TooltipTrigger>
                        <code className='text-sm'>{doctor.licenseNumber}</code>
                      </TooltipTrigger>
                      <TooltipContent>License Number</TooltipContent>
                    </Tooltip>
                  </TableCell>
                  <TableCell className='hidden md:table-cell'>{doctor.phone}</TableCell>
                  <TableCell className='hidden lg:table-cell'>
                    <a
                      className='text-blue-600 hover:underline'
                      href={`mailto:${doctor.email}`}
                      onClick={e => e.stopPropagation()}
                    >
                      {doctor.email}
                    </a>
                  </TableCell>
                  <TableCell className='hidden xl:table-cell'>
                    {format(new Date(doctor.createdAt), 'MMM dd, yyyy')}
                  </TableCell>
                  <TableCell className='hidden 2xl:table-cell'>
                    {getStatusBadge(doctor.availabilityStatus || 'Inactive')}
                  </TableCell>
                  <TableCell>
                    <div
                      className='flex items-center gap-2'
                      onClick={e => e.stopPropagation()}
                    >
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div>
                            <ViewAction href={`/record/doctors/${doctor.id}`} />
                          </div>
                        </TooltipTrigger>
                        <TooltipContent>View doctor details</TooltipContent>
                      </Tooltip>

                      {isAdmin && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div>
                              <ActionDialog
                                deleteType='doctor'
                                id={doctor.id}
                                onSuccess={handleDoctorDeleted}
                                type='delete'
                              />
                            </div>
                          </TooltipTrigger>
                          <TooltipContent>Delete doctor</TooltipContent>
                        </Tooltip>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className='mt-6'>
            <Pagination
              currentPage={pagination.page}
              limit={search.limit || 10}
              onPageChange={handlePageChange}
              totalPages={pagination.totalPages}
              totalRecords={pagination.totalRecords}
            />
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}
