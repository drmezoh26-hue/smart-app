/** biome-ignore-all lint/suspicious/noExplicitAny: <ok> */
'use client';

import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable
} from '@tanstack/react-table';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Search } from 'lucide-react';
import type React from 'react';
import { useMemo, useState } from 'react';

import { cn } from '@/lib/utils';

import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

export interface TableColumn<T> {
  header: string;
  key: keyof T | string;
  className?: string;
  sortable?: boolean;
  searchable?: boolean;
  cell?: (value: any, row: T) => React.ReactNode;
}

interface TableProps<T> {
  columns: TableColumn<T>[];
  renderRow?: (item: T) => React.ReactNode;
  data: T[];
  loading?: boolean;
  showSearch?: boolean;
  showPagination?: boolean;
  pageSize?: number;
  onRowClick?: (item: T) => void;
  emptyMessage?: string;
  className?: string;
}

export const Table = <T extends Record<string, unknown>>({
  columns,
  data,
  loading = false,
  showSearch = true,
  showPagination = true,
  pageSize = 10,
  onRowClick,
  emptyMessage = 'No data found',
  className
}: TableProps<T>) => {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize
  });

  // Transform columns for TanStack Table
  const tableColumns = useMemo(() => {
    const columnHelper = createColumnHelper<T>();

    return columns.map(col => {
      return columnHelper.accessor(col.key as any, {
        id: col.key as string,
        header: ({ column }) => (
          <div className='flex items-center gap-1'>
            <span>{col.header}</span>
            {col.sortable !== false && (
              <button
                className='ml-1 hover:text-gray-700'
                onClick={() => column.toggleSorting()}
                type='button'
              >
                {{
                  asc: <ChevronUp className='h-3 w-3' />,
                  desc: <ChevronDown className='h-3 w-3' />
                }[column.getIsSorted() as string] ?? (
                  <div className='opacity-0 group-hover:opacity-100'>
                    <ChevronUp className='h-3 w-3' />
                  </div>
                )}
              </button>
            )}
          </div>
        ),
        cell: info => {
          const value = info.getValue();
          if (col.cell) {
            return col.cell(value, info.row.original);
          }
          return value;
        },
        enableSorting: col.sortable !== false
      });
    });
  }, [columns]);

  const table = useReactTable({
    data,
    columns: tableColumns,
    state: {
      sorting,
      globalFilter,
      pagination
    },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    globalFilterFn: 'includesString'
  });

  if (loading) {
    return (
      <div className='space-y-4'>
        {showSearch && <div className='h-10 w-full animate-pulse rounded bg-gray-200' />}
        <div className='rounded-md border'>
          <div className='h-96 animate-pulse bg-gray-100' />
        </div>
      </div>
    );
  }

  return (
    <div className={cn('space-y-4', className)}>
      {/* Search Input */}
      {showSearch && (
        <div className='relative'>
          <Search className='absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400' />
          <Input
            className='pl-9'
            onChange={e => setGlobalFilter(e.target.value)}
            placeholder='Search...'
            value={globalFilter}
          />
        </div>
      )}

      {/* Table */}
      <div className='overflow-x-auto rounded-md border'>
        <table className='min-w-full divide-y divide-gray-200'>
          <thead className='bg-gray-50'>
            {table.getHeaderGroups().map(headerGroup => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <th
                    className='group px-4 py-3 text-left font-medium text-gray-500 text-xs uppercase tracking-wider'
                    key={header.id}
                  >
                    {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody className='divide-y divide-gray-200 bg-white'>
            {table.getRowModel().rows.map(row => (
              <tr
                className={cn('transition-colors', onRowClick && 'cursor-pointer hover:bg-gray-50')}
                key={row.id}
                onClick={() => onRowClick?.(row.original)}
              >
                {row.getVisibleCells().map(cell => (
                  <td
                    className='whitespace-nowrap px-4 py-3 text-sm'
                    key={cell.id}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
            {table.getRowModel().rows.length === 0 && (
              <tr>
                <td
                  className='px-4 py-8 text-center text-gray-500 text-sm'
                  colSpan={columns.length}
                >
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {showPagination && table.getPageCount() > 1 && (
        <div className='flex items-center justify-between'>
          <div className='text-gray-500 text-sm'>
            Showing {table.getState().pagination.pageIndex + 1} of {table.getPageCount()} pages
            {' · '}
            {table.getFilteredRowModel().rows.length} total rows
          </div>
          <div className='flex items-center gap-2'>
            <Button
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
              size='sm'
              variant='outline'
            >
              <ChevronLeft className='h-4 w-4' />
            </Button>
            <Select
              onValueChange={value => table.setPageSize(Number(value))}
              value={table.getState().pagination.pageSize.toString()}
            >
              <SelectTrigger className='w-24'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[5, 10, 20, 30, 40, 50].map(size => (
                  <SelectItem
                    key={size}
                    value={size.toString()}
                  >
                    {size} rows
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
              size='sm'
              variant='outline'
            >
              <ChevronRight className='h-4 w-4' />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

// Legacy wrapper for backward compatibility
interface LegacyTableProps<T> {
  columns: { header: string; key: string; className?: string }[];
  renderRow: (item: T) => React.ReactNode;
  data: T[];
}

export const LegacyTable = <T extends { index?: number } & Record<string, any>>({
  columns,
  renderRow,
  data
}: LegacyTableProps<T>) => {
  return (
    <table className='mt-4 w-full'>
      <thead>
        <tr className='text-left text-gray-500 text-sm lg:uppercase'>
          {columns.map(({ header, key, className }) => (
            <th
              className={className}
              key={key}
            >
              {header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data?.length < 1 && (
          <tr className='py-10 text-base text-gray-400'>
            <td
              className='text-center'
              colSpan={columns.length}
            >
              No Data Found
            </td>
          </tr>
        )}
        {data?.length > 0 && data.map((item, id) => renderRow({ ...item, index: id }))}
      </tbody>
    </table>
  );
};
