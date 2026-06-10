'use client';

import { Link } from '@tanstack/react-router';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable
} from '@tanstack/react-table';
import { BriefcaseBusiness, ChevronDown, ChevronUp, Search } from 'lucide-react';
import { useMemo, useState } from 'react';

import { formatDateTime } from '@/utils';

import type { Diagnosis, LabTest, MedicalRecords, Patient } from '../types/interfaces';
import { MedicalHistoryDialog } from './medical-history-dialog';
import { ProfileImage } from './profile-image';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';

export interface ExtendedMedicalHistory extends MedicalRecords {
  patient?: Patient;
  diagnosis: Diagnosis[];
  labTest: LabTest[];
}

interface DataProps {
  data: ExtendedMedicalHistory[];
  isShowProfile?: boolean;
}

export const MedicalHistory = ({ data, isShowProfile = false }: DataProps) => {
  const [globalFilter, setGlobalFilter] = useState('');

  const columnHelper = createColumnHelper<ExtendedMedicalHistory>();

  const columns = useMemo(() => {
    const cols = [
      columnHelper.accessor('id', {
        header: 'No',
        cell: info => `# ${info.getValue()}`
      }),
      ...(isShowProfile
        ? [
            columnHelper.accessor('patient', {
              header: 'Info',
              cell: info => {
                const patient = info.getValue();
                if (!patient) return null;
                return (
                  <div className='flex items-center gap-2 2xl:gap-4'>
                    <ProfileImage
                      name={`${patient.firstName} ${patient.lastName}`}
                      url={patient.img ?? undefined}
                    />
                    <div>
                      <h3 className='font-semibold'>{`${patient.firstName} ${patient.lastName}`}</h3>
                      <span className='hidden text-xs capitalize md:flex'>{patient.gender.toLowerCase()}</span>
                    </div>
                  </div>
                );
              }
            })
          ]
        : []),
      columnHelper.accessor('createdAt', {
        header: 'Date & Time',
        cell: info => formatDateTime(info.getValue().toString())
      }),
      columnHelper.accessor('doctorId', {
        header: 'Doctor',
        cell: info => info.getValue()
      }),
      columnHelper.accessor('diagnosis', {
        header: 'Diagnosis',
        cell: info => {
          const diagnosis = info.getValue();
          if (diagnosis.length === 0) {
            return <span className='text-gray-500 text-sm italic'>No diagnosis found</span>;
          }
          return (
            <MedicalHistoryDialog
              doctorId={info.row.original.doctorId}
              id={info.row.original.appointmentId}
              label={
                <div className='flex items-center gap-x-2 text-lg'>
                  {diagnosis.length}
                  <span className='text-sm'>Found</span>
                </div>
              }
              medicalId={info.row.original.id.toString()}
              patientId={info.row.original.patientId}
            />
          );
        }
      }),
      columnHelper.accessor('labTest', {
        header: 'Lab Test',
        cell: info => {
          const labTests = info.getValue();
          if (labTests.length === 0) {
            return <span className='text-gray-500 text-sm italic'>No lab test found</span>;
          }
          return (
            <div className='flex items-center gap-x-2 text-lg'>
              {labTests.length}
              <span className='text-sm'>Found</span>
            </div>
          );
        }
      }),
      columnHelper.display({
        id: 'actions',
        header: 'Actions',
        cell: info => (
          <Link
            className='flex items-center justify-center rounded-full bg-blue-600/10 px-1.5 py-1 text-blue-600 text-xs hover:underline md:text-sm'
            params={{ id: info.row.original.appointmentId.toString() }}
            to='/record/appointments/$id'
          >
            View
          </Link>
        )
      })
    ];
    return cols;
  }, [isShowProfile, columnHelper.accessor, columnHelper.display]);

  const table = useReactTable({
    data,
    columns,
    state: {
      globalFilter
    },
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 10
      }
    }
  });

  return (
    <div className='rounded-xl bg-white p-2 2xl:p-6'>
      <div className='mb-4 flex flex-col justify-between gap-4 md:flex-row md:items-center'>
        <div>
          <h1 className='font-semibold text-xl'>Medical History (All)</h1>
          <div className='flex items-center gap-1'>
            <BriefcaseBusiness
              className='text-gray-500'
              size={20}
            />
            <p className='font-semibold text-2xl'>{data?.length}</p>
            <span className='text-gray-600 text-sm xl:text-base'>total records</span>
          </div>
        </div>

        <div className='relative'>
          <Search className='absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400' />
          <Input
            className='pl-9'
            onChange={e => setGlobalFilter(e.target.value)}
            placeholder='Search records...'
            value={globalFilter}
          />
        </div>
      </div>

      <div className='overflow-x-auto'>
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map(headerGroup => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <TableHead
                    className='whitespace-nowrap'
                    key={header.id}
                  >
                    {header.isPlaceholder ? null : (
                      <div
                        className={`flex items-center gap-1 ${
                          header.column.getCanSort() ? 'cursor-pointer select-none' : ''
                        }`}
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {{
                          asc: <ChevronUp className='h-4 w-4' />,
                          desc: <ChevronDown className='h-4 w-4' />
                        }[header.column.getIsSorted() as string] ?? null}
                      </div>
                    )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map(row => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map(cell => (
                  <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className='mt-4 flex items-center justify-between'>
        <div className='text-gray-500 text-sm'>
          Showing {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1} to{' '}
          {Math.min(
            (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
            table.getFilteredRowModel().rows.length
          )}{' '}
          of {table.getFilteredRowModel().rows.length} entries
        </div>
        <div className='flex gap-2'>
          <Button
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
            size='sm'
            variant='outline'
          >
            Previous
          </Button>
          <Button
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
            size='sm'
            variant='outline'
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
};
