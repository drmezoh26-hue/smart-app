'use client';

import { Link } from '@tanstack/react-router';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

interface BloodPressureDataPoint {
  label: string;
  systolic: number;
  diastolic: number;
}

interface BloodPressureChartProps {
  average: string;
  data: BloodPressureDataPoint[];
  loading?: boolean;
  patientId?: string;
}

export const BloodPressureChart = ({ data, average, loading = false, patientId }: BloodPressureChartProps) => {
  const lastData = data?.[data.length - 1];

  if (loading) {
    return (
      <Card className='col-span-2 shadow-none'>
        <CardHeader>
          <Skeleton className='h-6 w-32' />
        </CardHeader>
        <CardContent>
          <div className='mb-4 flex items-center justify-between'>
            <div>
              <Skeleton className='h-7 w-24' />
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
      <Card className='col-span-2 shadow-none'>
        <CardHeader>
          <CardTitle>Blood Pressure</CardTitle>
        </CardHeader>
        <CardContent>
          <div className='flex h-[400px] items-center justify-center text-gray-500'>
            No blood pressure data available
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className='col-span-2 shadow-none'>
      <CardHeader>
        <CardTitle>Blood Pressure</CardTitle>
      </CardHeader>

      <CardContent>
        <div className='mb-4 flex items-center justify-between'>
          <div>
            <p className='font-semibold text-lg xl:text-xl'>
              {lastData?.systolic || 0}/{lastData?.diastolic || 0} mmHg
            </p>
            <p className='text-muted-foreground text-sm'>Recent Reading</p>
          </div>

          <div>
            <p className='font-semibold text-lg xl:text-xl'>{average}</p>
            <p className='text-muted-foreground text-sm'>7 Days Average</p>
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
              See Insight
            </Link>
          </Button>
        </div>

        <ResponsiveContainer
          height={400}
          width='100%'
        >
          <BarChart data={data}>
            <CartesianGrid
              stroke='#ddd'
              strokeDasharray='3 3'
              vertical={false}
            />
            <XAxis
              axisLine={false}
              dataKey='label'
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
                backgroundColor: 'white',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
              }}
            />
            <Legend
              align='left'
              verticalAlign='top'
              wrapperStyle={{
                paddingTop: '20px',
                paddingBottom: '40px',
                textTransform: 'capitalize'
              }}
            />
            <Bar
              dataKey='systolic'
              fill='#000000'
              legendType='circle'
              radius={[10, 10, 0, 0]}
            />
            <Bar
              dataKey='diastolic'
              fill='#2563eb'
              legendType='circle'
              radius={[10, 10, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};
