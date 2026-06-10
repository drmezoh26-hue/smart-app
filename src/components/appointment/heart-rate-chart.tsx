'use client';

import { Link } from '@tanstack/react-router';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

interface HeartRateDataPoint {
  label: string;
  value1: number;
  value2: number;
}

interface HeartRateChartProps {
  average: string;
  data: HeartRateDataPoint[];
  loading?: boolean;
  patientId?: string;
}

export const HeartRateChart = ({ average, data, loading = false, patientId }: HeartRateChartProps) => {
  const lastData = data?.[data.length - 1];

  if (loading) {
    return (
      <Card className='shadow-none'>
        <CardHeader>
          <Skeleton className='h-6 w-24' />
        </CardHeader>
        <CardContent>
          <div className='mb-4 flex items-center justify-between'>
            <div>
              <Skeleton className='h-7 w-20' />
              <Skeleton className='mt-1 h-4 w-20' />
            </div>
            <div>
              <Skeleton className='h-7 w-16' />
              <Skeleton className='mt-1 h-4 w-24' />
            </div>
            <Skeleton className='h-8 w-24' />
          </div>
          <Skeleton className='h-100 w-full' />
        </CardContent>
      </Card>
    );
  }

  if (!data || data.length === 0) {
    return (
      <Card className='shadow-none'>
        <CardHeader>
          <CardTitle>Heart Rate</CardTitle>
        </CardHeader>
        <CardContent>
          <div className='flex h-100 items-center justify-center text-gray-500'>No heart rate data available</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className='shadow-none'>
      <CardHeader>
        <CardTitle>Heart Rate</CardTitle>
      </CardHeader>

      <CardContent>
        <div className='mb-4 flex items-center justify-between'>
          <div>
            <p className='font-semibold text-lg xl:text-xl'>
              {lastData?.value1 || 0}-{lastData?.value2 || 0} bpm
            </p>
            <p className='text-gray-500 text-sm'>Recent Reading</p>
          </div>
          <div>
            <p className='font-semibold text-lg xl:text-xl'>{average} bpm</p>
            <p className='text-gray-500 text-sm'>Average Rate</p>
          </div>
          <Button
            asChild
            size='sm'
            variant='outline'
          >
            <Link
              params={patientId ? { id: patientId } : undefined}
              to={patientId ? '/patient/$id/insights' : '/'}
            >
              See Insights
            </Link>
          </Button>
        </div>

        <ResponsiveContainer
          height={400}
          width='100%'
        >
          <LineChart data={data}>
            <CartesianGrid
              stroke='#ddd'
              strokeDasharray='3 3'
              vertical={false}
            />
            <XAxis
              axisLine={false}
              dataKey='label'
              tick={{ fill: '#9ca3af' }}
              tickLine={false}
            />
            <YAxis
              axisLine={false}
              tick={{ fill: '#9ca3af' }}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                borderRadius: '10px',
                borderColor: '#fff',
                backgroundColor: 'white'
              }}
            />
            <Line
              activeDot={{ r: 8 }}
              dataKey='value1'
              name='Min Rate'
              stroke='#8884d8'
              type='monotone'
            />
            <Line
              dataKey='value2'
              name='Max Rate'
              stroke='#82ca9d'
              type='monotone'
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};
