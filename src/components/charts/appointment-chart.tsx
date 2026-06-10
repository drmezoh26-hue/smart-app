// src/components/charts/appointment-chart.tsx
'use client';

import { useQuery } from '@tanstack/react-query';
import { memo, useCallback, useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

// Absolute Project Path Aliases
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card';
import { Skeleton } from '#/components/ui/skeleton';
import { useMediaQuery } from '#/hooks/use-media-query';
import { cn } from '#/lib/utils';
import * as m from '#/paraglide/messages.js';
import type { AppointmentsChartProps } from '#/types/data-types';

import { getLocale } from '../../paraglide/runtime';

// Types
interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    name: string;
    color: string;
    fill?: string;
  }>;
  label?: string;
}

interface AppointmentChartProps {
  data?: AppointmentsChartProps;
  title?: string;
  loading?: boolean;
  height?: number | string;
  className?: string;
  showLegend?: boolean;
  showGrid?: boolean;
  animationDuration?: number;
  colors?: {
    scheduled: string;
    completed: string;
  };
}

// Constants
const DEFAULT_COLORS = {
  scheduled: '#000000',
  completed: '#2563eb'
};

const CHART_MARGINS = { top: 20, right: 30, left: 20, bottom: 5 };

// Memoized custom tooltip component
const CustomTooltip = memo(({ active, payload, label }: CustomTooltipProps) => {
  const currentLang = getLocale();
  const isRTL = currentLang === 'ar';
  if (!active || !payload?.length) return null;

  return (
    <div
      className='fade-in-0 zoom-in-95 animate-in rounded-lg border bg-white p-3 shadow-lg dark:bg-gray-800'
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      <p className='mb-2 font-semibold text-gray-900 dark:text-gray-100'>{label}</p>
      <div className='space-y-1'>
        {payload.map((item, index) => (
          <div
            className='flex items-center gap-2 text-sm'
            key={index}
          >
            <div
              className='h-3 w-3 rounded-full shadow-sm'
              style={{ backgroundColor: item.color }}
            />
            <span className='text-gray-600 dark:text-gray-300'>{item.name}:</span>
            <span className='font-semibold text-gray-900 dark:text-gray-100'>
              {new Intl.NumberFormat(currentLang).format(item.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
});

CustomTooltip.displayName = 'CustomTooltip';

// Memoized custom legend layout component
const CustomLegendContent = memo(({ payload }: { payload?: ReadonlyArray<{ color: string; value: string }> }) => {
  const currentLang = getLocale();

  const isRTL = currentLang === 'ar';

  if (!payload?.length) return null;

  return (
    <ul className={cn('flex flex-wrap gap-4 text-sm', isRTL ? 'justify-end' : 'justify-start')}>
      {payload.map((entry, index) => (
        <li
          className='flex cursor-pointer items-center gap-2 transition-opacity hover:opacity-70'
          key={`legend-${index}`}
        >
          <div
            className='h-3 w-3 rounded-full shadow-sm'
            style={{ backgroundColor: entry.color }}
          />
          <span className='text-gray-600 dark:text-gray-300'>{entry.value}</span>
        </li>
      ))}
    </ul>
  );
});

CustomLegendContent.displayName = 'CustomLegendContent';

// Loading skeleton container component
const ChartSkeleton = memo(({ className, height }: { className?: string; height?: number | string }) => (
  <Card className={className}>
    <CardHeader>
      <Skeleton className='h-6 w-32' />
    </CardHeader>
    <CardContent>
      <div
        className='flex items-center justify-center'
        style={{ height }}
      >
        <Skeleton className='h-full w-full' />
      </div>
    </CardContent>
  </Card>
));

ChartSkeleton.displayName = 'ChartSkeleton';

// Main chart runtime visualization
export const AppointmentChart = memo(
  ({
    data,
    title = 'Appointments',
    loading = false,
    height = 350, // Using specific number base for Recharts layout engine reliability
    className = '',
    showLegend = true,
    showGrid = true,
    animationDuration = 500,
    colors = DEFAULT_COLORS
  }: AppointmentChartProps) => {
    const currentLang = getLocale();
    const isRTL = currentLang === 'ar';
    const isMobile = useMediaQuery('(max-width: 768px)');

    // Resolved names tracking the locale tag directly to prevent stale language states
    const barNames = useMemo(
      () => ({
        scheduled: m.scheduled_appointments?.() || 'Scheduled Appointments',
        completed: m.completed_appointments?.() || 'Completed Appointments'
      }),
      []
    );

    // Handle empty state gracefully
    if (!loading && (!data || data.length === 0)) {
      return (
        <Card className={className}>
          <CardHeader>
            <CardTitle>{title}</CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className='flex items-center justify-center text-gray-500 dark:text-gray-400'
              style={{ height }}
            >
              <span>{m.no_appointment_data_available?.() || 'No appointment data available'}</span>
            </div>
          </CardContent>
        </Card>
      );
    }

    if (loading) {
      return (
        <ChartSkeleton
          className={className}
          height={height}
        />
      );
    }

    return (
      <Card className={cn('overflow-hidden', className)}>
        <CardHeader className='pb-2'>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Removed wrapper constraints to eliminate collapsing grid viewport issues */}
          <ResponsiveContainer
            height={height as number | `${number}%`}
            width='100%'
          >
            <BarChart
              barSize={isMobile ? 20 : 25}
              data={data}
              margin={CHART_MARGINS}
            >
              {showGrid && (
                <CartesianGrid
                  className='dark:stroke-gray-700'
                  stroke='#e5e7eb'
                  strokeDasharray='3 3'
                  vertical={false}
                />
              )}
              <XAxis
                angle={isMobile ? -45 : 0}
                axisLine={false}
                dataKey='name'
                height={isMobile ? 60 : 30}
                interval={isMobile ? 1 : 0}
                reversed={isRTL}
                textAnchor={isMobile ? 'end' : 'middle'}
                tick={{ fill: '#6b7280', fontSize: isMobile ? 10 : 12 }}
                tickLine={false}
              />
              <YAxis
                axisLine={false}
                orientation={isRTL ? 'right' : 'left'}
                tick={{ fill: '#6b7280', fontSize: isMobile ? 10 : 12 }}
                tickLine={false}
                width={isMobile ? 30 : 40}
              />
              <Tooltip
                content={<CustomTooltip />}
                cursor={{ fill: 'rgba(0,0,0,0.05)' }}
              />
              {showLegend && (
                <Legend
                  align={isRTL ? 'right' : 'left'}
                  content={<CustomLegendContent />}
                  verticalAlign='top'
                  wrapperStyle={{
                    paddingBottom: '20px',
                    textTransform: 'capitalize'
                  }}
                />
              )}
              <Bar
                animationDuration={animationDuration}
                dataKey='appointment'
                fill={colors.scheduled}
                name={barNames.scheduled}
                radius={[4, 4, 0, 0]}
              />
              <Bar
                animationDuration={animationDuration}
                dataKey='completed'
                fill={colors.completed}
                name={barNames.completed}
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    );
  }
);

AppointmentChart.displayName = 'AppointmentChart';

// Enhanced React Query hook utilizing Paraglide current language keys
export function useAppointmentStats(options?: { enabled?: boolean; refetchInterval?: number; year?: number }) {
  const currentLang = getLocale();

  return useQuery({
    queryKey: ['appointment-stats', options?.year, currentLang],
    queryFn: async () => {
      const { getAppointmentStats } = await import('#/server/dashboard');
      const result = await getAppointmentStats({ data: { year: options?.year } });

      if (!result.success) {
        throw new Error(result.message || 'Failed to fetch appointment stats');
      }

      return result.data;
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    ...options
  });
}

// Client container handling custom asynchronous error fallbacks
interface AppointmentChartWithDataProps extends Omit<AppointmentChartProps, 'data' | 'loading'> {
  enableRealtime?: boolean;
  year?: number;
  onError?: (error: Error) => void;
}

export function AppointmentChartWithData({
  enableRealtime = false,
  year,
  onError,
  ...props
}: AppointmentChartWithDataProps) {
  const { data, isLoading, error, refetch } = useAppointmentStats({
    enabled: true,
    year,
    refetchInterval: enableRealtime ? 30000 : undefined
  });

  const handleRetry = useCallback(() => {
    refetch();
  }, [refetch]);

  if (error) {
    onError?.(error as Error);

    return (
      <Card className={props.className}>
        <CardHeader>
          <CardTitle>{props.title || 'Appointments'}</CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className='flex flex-col items-center justify-center gap-3 text-red-500'
            style={{ height: props.height || 350 }}
          >
            <p className='text-center'>{m.failed_to_load_chart_data?.() || 'Failed to load chart data'}</p>
            <p className='text-center text-gray-500 text-sm'>{(error as Error)?.message}</p>
            <button
              className='rounded-md bg-gray-100 px-4 py-2 font-medium text-sm transition-colors hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700'
              onClick={handleRetry}
              type='button'
            >
              {m.retry?.() || 'Retry'}
            </button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <AppointmentChart
      data={data}
      loading={isLoading}
      {...props}
    />
  );
}

// Local PowerSync Database Stream Pipeline Interface
interface AppointmentChartRealtimeProps extends AppointmentChartWithDataProps {
  userId: string;
}

export function AppointmentChartRealtime({ userId, enableRealtime = true, ...props }: AppointmentChartRealtimeProps) {
  const currentLang = getLocale();

  const { data: powerSyncData, isLoading: powerSyncLoading } = useQuery({
    queryKey: ['power-sync', 'appointment-stats', userId, props.year, currentLang],
    queryFn: async () => {
      const { getRealtimeAppointmentStats } = await import('#/server/dashboard');
      // Wrapped parameters in data object to match server function signature
      const response = await getRealtimeAppointmentStats({ data: { userId, year: props.year } });
      if (!response.success) throw new Error(response.message);
      return response.data;
    },
    staleTime: 0,
    refetchInterval: enableRealtime ? 10000 : false
  });

  return (
    <AppointmentChart
      data={powerSyncData}
      loading={powerSyncLoading}
      {...props}
    />
  );
}
