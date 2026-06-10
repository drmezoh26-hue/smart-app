// routes/patient/$id/insights.tsx

import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Link, redirect } from '@tanstack/react-router';
import { format, isValid } from 'date-fns';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Calendar,
  Download,
  Droplet,
  Heart,
  Ruler,
  Share2,
  Syringe
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getSession } from '@/lib/auth/functions';
import type { HealthInsights } from '@/server/patient';
import {
  type AppointmentHistory,
  type GrowthDataPoint,
  getPatientAppointmentHistory,
  getPatientGrowthData,
  getPatientHealthInsights,
  getPatientImmunizations,
  getPatientVitalsHistory,
  type ImmunizationRecord,
  type VitalsHistory
} from '@/server/patient';

import type { AppointmentStatus } from '../../../types/interfaces';

// // Types
// interface BloodPressureDataPoint {
//   label: string;
//   systolic: number;
//   diastolic: number;
// }

interface VitalsChartProps {
  data: VitalsHistory[];
  loading?: boolean;
  patientId?: string;
}

interface GrowthChartProps {
  data: GrowthDataPoint[];
  loading?: boolean;
}

interface ImmunizationTimelineProps {
  data: ImmunizationRecord[];
  loading?: boolean;
}

// Route definition
export const Route = createFileRoute('/(protected)/patient/$id/insights')({
  beforeLoad: async ({ params }) => {
    const session = await getSession();
    if (!session) {
      throw redirect({ to: '/sign-in' });
    }
    return { patientId: params.id };
  },
  loader: async ({ params }) => {
    // Prefetch initial data
    const [insights, vitals, growth, immunizations, appointments] = await Promise.all([
      getPatientHealthInsights({ data: { patientId: params.id } }),
      getPatientVitalsHistory({ data: { patientId: params.id } }),
      getPatientGrowthData({ data: { patientId: params.id } }),
      getPatientImmunizations({ data: { patientId: params.id } }),
      getPatientAppointmentHistory({
        data: {
          patientId: params.id,
          date: new Date()
        }
      })
    ]);

    return { insights, vitals, growth, immunizations, appointments };
  },
  component: PatientInsightsPage
});

// Blood Pressure Chart Component (optimized)
const BloodPressureChart = ({ data, loading = false, patientId }: VitalsChartProps) => {
  const lastData = data?.[data.length - 1];
  const avgSystolic = data?.reduce((acc, curr) => acc + curr.systolic, 0) / (data?.length || 1);
  const avgDiastolic = data?.reduce((acc, curr) => acc + curr.diastolic, 0) / (data?.length || 1);

  if (loading) {
    return <BloodPressureChartSkeleton />;
  }

  if (!data || data.length === 0) {
    return (
      <Card className='shadow-none'>
        <CardHeader>
          <CardTitle>Blood Pressure</CardTitle>
        </CardHeader>
        <CardContent>
          <div className='flex h-100 items-center justify-center text-gray-500'>No blood pressure data available</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className='shadow-none'>
      <CardHeader>
        <CardTitle className='flex items-center justify-between'>
          <span>Blood Pressure Trends</span>
          <Badge
            className='gap-1'
            variant='outline'
          >
            <Activity className='h-3 w-3' />
            Last 30 Days
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className='mb-6 grid grid-cols-1 gap-4 md:grid-cols-3'>
          <div className='rounded-lg bg-blue-50 p-4 dark:bg-blue-950'>
            <p className='text-gray-600 text-sm dark:text-gray-400'>Recent Reading</p>
            <p className='font-bold text-2xl text-gray-900 dark:text-white'>
              {lastData?.systolic || 0}/{lastData?.diastolic || 0} mmHg
            </p>
            <p className='text-gray-500 text-xs'>{lastData?.date}</p>
          </div>
          <div className='rounded-lg bg-green-50 p-4 dark:bg-green-950'>
            <p className='text-gray-600 text-sm dark:text-gray-400'>30-Day Average</p>
            <p className='font-bold text-2xl text-gray-900 dark:text-white'>
              {Math.round(avgSystolic)}/{Math.round(avgDiastolic)} mmHg
            </p>
            <p className='text-gray-500 text-xs'>Normal range: 90-120/60-80</p>
          </div>
          <div className='rounded-lg bg-purple-50 p-4 dark:bg-purple-950'>
            <p className='text-gray-600 text-sm dark:text-gray-400'>Status</p>
            <p className='font-bold text-2xl text-gray-900 dark:text-white'>
              {avgSystolic > 120 ? 'Elevated' : avgSystolic < 90 ? 'Low' : 'Normal'}
            </p>
            <Button
              asChild
              className='h-auto p-0'
              size='sm'
              variant='link'
            >
              <Link
                params={{ id: patientId || '' }}
                to='/patient/$id/insights'
              >
                View Detailed Insights →
              </Link>
            </Button>
          </div>
        </div>

        <ResponsiveContainer
          height={400}
          width='100%'
        >
          <BarChart data={data}>
            <CartesianGrid
              stroke='#e5e7eb'
              strokeDasharray='3 3'
              vertical={false}
            />
            <XAxis
              dataKey='label'
              tick={{ fill: '#6b7280', fontSize: 12 }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#6b7280', fontSize: 12 }}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                borderRadius: '8px',
                border: '1px solid #e5e7eb',
                backgroundColor: 'white',
                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
              }}
            />
            <Legend />
            <Bar
              dataKey='systolic'
              fill='#1e3a8a'
              name='Systolic (mmHg)'
              radius={[8, 8, 0, 0]}
            />
            <Bar
              dataKey='diastolic'
              fill='#3b82f6'
              name='Diastolic (mmHg)'
              radius={[8, 8, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
};

// Growth Chart Component
const GrowthChart = ({ data, loading = false }: GrowthChartProps) => {
  if (loading) {
    return (
      <Card className='shadow-none'>
        <CardHeader>
          <Skeleton className='h-6 w-32' />
        </CardHeader>
        <CardContent>
          <Skeleton className='h-75 w-full' />
        </CardContent>
      </Card>
    );
  }

  if (!data || data.length === 0) {
    return (
      <Card className='shadow-none'>
        <CardHeader>
          <CardTitle>Growth Tracking</CardTitle>
        </CardHeader>
        <CardContent>
          <div className='flex h-75 items-center justify-center text-gray-500'>No growth data available</div>
        </CardContent>
      </Card>
    );
  }

  const percentiles = [
    { value: 5, label: '5th', color: '#fbbf24' },
    { value: 50, label: '50th', color: '#10b981' },
    { value: 95, label: '95th', color: '#ef4444' }
  ];

  return (
    <Card className='shadow-none'>
      <CardHeader>
        <CardTitle className='flex items-center justify-between'>
          <span>Growth & Development</span>
          <Badge
            className='gap-1'
            variant='outline'
          >
            <Ruler className='h-3 w-3' />
            WHO Standards
          </Badge>
        </CardTitle>
        <CardDescription>Weight and height progression over time</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs
          className='w-full'
          defaultValue='weight'
        >
          <TabsList className='grid w-full grid-cols-2'>
            <TabsTrigger value='weight'>Weight</TabsTrigger>
            <TabsTrigger value='height'>Height</TabsTrigger>
          </TabsList>
          <TabsContent value='weight'>
            <ResponsiveContainer
              height={400}
              width='100%'
            >
              <LineChart data={data}>
                <CartesianGrid strokeDasharray='3 3' />
                <XAxis dataKey='date' />
                <YAxis label={{ value: 'Weight (kg)', angle: -90, position: 'insideLeft' }} />
                <Tooltip />
                <Legend />
                {percentiles.map(p => (
                  <Line
                    dataKey={`weightPercentile${p.value}`}
                    dot={false}
                    key={p.value}
                    name={`${p.label} Percentile`}
                    stroke={p.color}
                    strokeDasharray='5 5'
                    type='monotone'
                  />
                ))}
                <Line
                  dataKey='weight'
                  dot={{ r: 4 }}
                  name='Actual Weight'
                  stroke='#2563eb'
                  strokeWidth={2}
                  type='monotone'
                />
              </LineChart>
            </ResponsiveContainer>
          </TabsContent>
          <TabsContent value='height'>
            <ResponsiveContainer
              height={400}
              width='100%'
            >
              <LineChart data={data}>
                <CartesianGrid strokeDasharray='3 3' />
                <XAxis dataKey='date' />
                <YAxis label={{ value: 'Height (cm)', angle: -90, position: 'insideLeft' }} />
                <Tooltip />
                <Legend />
                {percentiles.map(p => (
                  <Line
                    dataKey={`heightPercentile${p.value}`}
                    dot={false}
                    key={p.value}
                    name={`${p.label} Percentile`}
                    stroke={p.color}
                    strokeDasharray='5 5'
                    type='monotone'
                  />
                ))}
                <Line
                  dataKey='height'
                  dot={{ r: 4 }}
                  name='Actual Height'
                  stroke='#10b981'
                  strokeWidth={2}
                  type='monotone'
                />
              </LineChart>
            </ResponsiveContainer>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

// Immunization Timeline Component
const ImmunizationTimeline = ({ data, loading = false }: ImmunizationTimelineProps) => {
  if (loading) {
    return (
      <Card className='shadow-none'>
        <CardHeader>
          <Skeleton className='h-6 w-32' />
        </CardHeader>
        <CardContent>
          <div className='space-y-4'>
            {[1, 2, 3].map(i => (
              <Skeleton
                className='h-20 w-full'
                key={i}
              />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data || data.length === 0) {
    return (
      <Card className='shadow-none'>
        <CardHeader>
          <CardTitle>Immunizations</CardTitle>
        </CardHeader>
        <CardContent>
          <div className='flex h-50 items-center justify-center text-gray-500'>No immunization records available</div>
        </CardContent>
      </Card>
    );
  }

  const completedCount = data.filter(v => v.status === 'COMPLETED').length;
  const completionRate = (completedCount / data.length) * 100;

  return (
    <Card className='shadow-none'>
      <CardHeader>
        <CardTitle className='flex items-center justify-between'>
          <span>Immunization Schedule</span>
          <Badge
            className='gap-1'
            variant='secondary'
          >
            <Syringe className='h-3 w-3' />
            {completedCount}/{data.length} Completed
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className='mb-4'>
          <div className='flex justify-between text-sm'>
            <span>Completion Rate</span>
            <span>{Math.round(completionRate)}%</span>
          </div>
          <Progress
            className='h-2'
            value={completionRate}
          />
        </div>

        <ScrollArea className='h-[400px]'>
          <div className='space-y-4'>
            {data.map(vaccine => (
              <div
                className='flex items-start gap-4 rounded-lg border p-4'
                key={vaccine.id}
              >
                <div
                  className={`rounded-full p-2 ${vaccine.status === 'COMPLETED' ? 'bg-green-100' : 'bg-yellow-100'}`}
                >
                  <Syringe
                    className={`h-4 w-4 ${vaccine.status === 'COMPLETED' ? 'text-green-600' : 'text-yellow-600'}`}
                  />
                </div>
                <div className='flex-1'>
                  <div className='flex items-center justify-between'>
                    <h4 className='font-semibold'>{vaccine.vaccineName}</h4>
                    <Badge variant={vaccine.status === 'COMPLETED' ? 'default' : 'secondary'}>{vaccine.status}</Badge>
                  </div>
                  <p className='text-gray-600 text-sm'>
                    Due: {(() => {
                      const parsedDate = new Date(vaccine.dueDate);
                      return isValid(parsedDate) ? format(parsedDate, 'MMM dd, yyyy') : String(vaccine.dueDate);
                    })()}
                  </p>
                  {vaccine.dateAdministered && (
                    <p className='text-gray-500 text-sm'>
                      Administered:{' '}
                      {vaccine.dateAdministered instanceof Date
                        ? format(vaccine.dateAdministered as Date, 'MMM dd, yyyy')
                        : String(vaccine.dateAdministered)}
                    </p>
                  )}
                  {vaccine.notes && <p className='mt-1 text-gray-500 text-sm'>{vaccine.notes}</p>}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
};

// Health Metrics Overview Component
const HealthMetricsOverview = ({ insights }: { insights: HealthInsights }) => {
  const metrics = [
    {
      title: 'BMI',
      value: insights.bmi,
      unit: 'kg/m²',
      status: insights.bmiStatus,
      icon: Activity,
      color: 'blue'
    },
    {
      title: 'Blood Pressure',
      value: `${insights.avgSystolic}/${insights.avgDiastolic}`,
      unit: 'mmHg',
      status: insights.bpStatus,
      icon: Heart,
      color: 'red'
    },
    {
      title: 'Heart Rate',
      value: insights.avgHeartRate,
      unit: 'bpm',
      status: insights.hrStatus,
      icon: Activity,
      color: 'green'
    },
    {
      title: 'Oxygen Level',
      value: insights.avgOxygen,
      unit: '%',
      status: insights.oxygenStatus,
      icon: Droplet,
      color: 'purple'
    }
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'normal':
        return 'text-green-600 bg-green-100';
      case 'elevated':
        return 'text-yellow-600 bg-yellow-100';
      case 'high':
        return 'text-red-600 bg-red-100';
      case 'low':
        return 'text-blue-600 bg-blue-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  return (
    <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-4'>
      {metrics.map(metric => (
        <Card
          className='shadow-none'
          key={metric.title}
        >
          <CardContent className='p-4'>
            <div className='flex items-center justify-between'>
              <div className={`rounded-full p-2 bg-${metric.color}-100`}>
                <metric.icon className={`h-4 w-4 text-${metric.color}-600`} />
              </div>
              <Badge className={getStatusColor(metric.status)}>{metric.status}</Badge>
            </div>
            <div className='mt-4'>
              <p className='text-gray-600 text-sm'>{metric.title}</p>
              <p className='font-bold text-2xl'>
                {metric.value} <span className='font-normal text-gray-500 text-sm'>{metric.unit}</span>
              </p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

// Appointment History Component
const AppointmentHistory = ({ data, loading = false }: { data: AppointmentHistory[]; loading?: boolean }) => {
  if (loading) {
    return (
      <Card className='shadow-none'>
        <CardHeader>
          <Skeleton className='h-6 w-32' />
        </CardHeader>
        <CardContent>
          <div className='space-y-4'>
            {[1, 2, 3].map(i => (
              <Skeleton
                className='h-16 w-full'
                key={i}
              />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!data || data.length === 0) {
    return (
      <Card className='shadow-none'>
        <CardHeader>
          <CardTitle>Recent Appointments</CardTitle>
        </CardHeader>
        <CardContent>
          <div className='flex h-50 items-center justify-center text-gray-500'>No appointment history available</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className='shadow-none'>
      <CardHeader>
        <CardTitle>Recent Appointments</CardTitle>
      </CardHeader>
      <CardContent>
        <div className='space-y-4'>
          {data.map(appointment => (
            <div
              className='flex items-center justify-between border-b pb-4 last:border-0'
              key={appointment.id}
            >
              <div className='flex items-center gap-3'>
                <div className='rounded-full bg-blue-100 p-2'>
                  <Calendar className='h-4 w-4 text-blue-600' />
                </div>
                <div>
                  <p className='font-medium'>{appointment.doctorName || 'Unknown Doctor'}</p>
                  <p className='text-gray-500 text-sm'>{format(new Date(appointment.date), 'MMM dd, yyyy')}</p>
                </div>
              </div>
              <Badge variant={appointment.status === 'COMPLETED' ? 'default' : 'secondary'}>{appointment.status}</Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

// Skeleton Components
const BloodPressureChartSkeleton = () => (
  <Card className='shadow-none'>
    <CardHeader>
      <Skeleton className='h-6 w-32' />
    </CardHeader>
    <CardContent>
      <div className='mb-4 grid grid-cols-1 gap-4 md:grid-cols-3'>
        {[1, 2, 3].map(i => (
          <Skeleton
            className='h-24 w-full'
            key={i}
          />
        ))}
      </div>
      <Skeleton className='h-100 w-full' />
    </CardContent>
  </Card>
);

// Main Page Component
function PatientInsightsPage() {
  const { id: patientId } = Route.useParams();
  const { insights, vitals, growth, immunizations, appointments } = Route.useLoaderData();

  const { data: vitalsData, isLoading: vitalsLoading } = useQuery({
    queryKey: ['patient-vitals', patientId],
    queryFn: () => getPatientVitalsHistory({ data: { patientId } }),
    initialData: vitals
  });

  const { data: growthData, isLoading: growthLoading } = useQuery({
    queryKey: ['patient-growth', patientId],
    queryFn: () => getPatientGrowthData({ data: { patientId } }),
    initialData: growth
  });

  const { data: immunizationsData, isLoading: immunizationsLoading } = useQuery({
    queryKey: ['patient-immunizations', patientId],
    queryFn: async () => (await getPatientImmunizations({ data: { patientId } })) || [],
    initialData: immunizations
  });

  const { data: appointmentsData, isLoading: appointmentsLoading } = useQuery({
    queryKey: ['patient-appointments', patientId],
    queryFn: async () => {
      const res = await getPatientAppointmentHistory({
        data: {
          patientId,
          date: new Date()
        }
      });
      return res.success ? res.data : [];
    },
    initialData: appointments?.success ? appointments.data : []
  });

  return (
    <div className='container mx-auto space-y-6 p-6'>
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-4'>
          <Button
            asChild
            size='sm'
            variant='ghost'
          >
            <Link
              params={{ id: patientId }}
              to='/patient/$id'
            >
              <ArrowLeft className='mr-2 h-4 w-4' />
              Back to Profile
            </Link>
          </Button>
          <div>
            <h1 className='font-bold text-3xl'>Health Insights</h1>
            <p className='text-gray-600'>Comprehensive health analytics and trends</p>
          </div>
        </div>
        <div className='flex gap-2'>
          <Button
            size='sm'
            variant='outline'
          >
            <Download className='mr-2 h-4 w-4' />
            Export Report
          </Button>
          <Button
            size='sm'
            variant='outline'
          >
            <Share2 className='mr-2 h-4 w-4' />
            Share
          </Button>
        </div>
      </div>

      {/* Health Metrics Overview */}
      <HealthMetricsOverview insights={insights} />

      {/* Main Tabs */}
      <Tabs
        className='w-full'
        defaultValue='vitals'
      >
        <TabsList className='grid w-full grid-cols-4 lg:w-100'>
          <TabsTrigger value='vitals'>Vitals</TabsTrigger>
          <TabsTrigger value='growth'>Growth</TabsTrigger>
          <TabsTrigger value='immunizations'>Immunizations</TabsTrigger>
          <TabsTrigger value='appointments'>Appointments</TabsTrigger>
        </TabsList>

        <TabsContent
          className='mt-6 space-y-6'
          value='vitals'
        >
          <BloodPressureChart
            data={vitalsData}
            loading={vitalsLoading}
            patientId={patientId}
          />

          {/* Additional vitals charts can be added here */}
          <div className='grid gap-6 md:grid-cols-2'>
            <Card>
              <CardHeader>
                <CardTitle>Heart Rate Trends</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer
                  height={300}
                  width='100%'
                >
                  <LineChart data={vitalsData}>
                    <CartesianGrid strokeDasharray='3 3' />
                    <XAxis dataKey='label' />
                    <YAxis />
                    <Tooltip />
                    <Line
                      dataKey='heartRate'
                      name='Heart Rate (bpm)'
                      stroke='#ef4444'
                      type='monotone'
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Oxygen Saturation</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer
                  height={300}
                  width='100%'
                >
                  <AreaChart data={vitalsData}>
                    <CartesianGrid strokeDasharray='3 3' />
                    <XAxis dataKey='label' />
                    <YAxis domain={[90, 100]} />
                    <Tooltip />
                    <Area
                      dataKey='oxygenLevel'
                      fill='#10b981'
                      fillOpacity={0.3}
                      name='SpO2 (%)'
                      stroke='#10b981'
                      type='monotone'
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent
          className='mt-6'
          value='growth'
        >
          <GrowthChart
            data={growthData}
            loading={growthLoading}
          />
        </TabsContent>

        <TabsContent
          className='mt-6'
          value='immunizations'
        >
          <ImmunizationTimeline
            data={immunizationsData}
            loading={immunizationsLoading}
          />
        </TabsContent>

        <TabsContent
          className='mt-6'
          value='appointments'
        >
          <AppointmentHistory
            data={(Array.isArray(appointmentsData) ? appointmentsData : []).map(app => ({
              id: String(app.id || ''),
              doctorName: app.doctor?.name || app.doctor.name || 'Unknown Doctor',
              date: app.appointmentDate || app.appointmentDate || new Date(),
              status: (app.status as AppointmentStatus) || 'PENDING',
              type: app.type as string
            }))}
            loading={appointmentsLoading}
          />
        </TabsContent>
      </Tabs>

      {/* Health Recommendations */}
      <Card className='border-blue-200 bg-blue-50 shadow-none dark:bg-blue-950'>
        <CardHeader>
          <CardTitle className='flex items-center gap-2'>
            <AlertCircle className='h-5 w-5 text-blue-600' />
            AI-Powered Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className='space-y-3'>
            <div className='flex items-start gap-3'>
              <div className='rounded-full bg-blue-100 p-1 dark:bg-blue-900'>
                <Heart className='h-3 w-3 text-blue-600' />
              </div>
              <p className='text-sm'>
                {insights.bpStatus === 'elevated'
                  ? 'Blood pressure is slightly elevated. Consider reducing sodium intake and increasing physical activity.'
                  : insights.bmiStatus === 'high'
                    ? 'BMI indicates overweight. Schedule a nutrition consultation for personalized dietary advice.'
                    : 'All health metrics are within normal ranges. Continue maintaining healthy habits!'}
              </p>
            </div>
            <div className='flex items-start gap-3'>
              <div className='rounded-full bg-blue-100 p-1 dark:bg-blue-900'>
                <Calendar className='h-3 w-3 text-blue-600' />
              </div>
              <p className='text-sm'>
                Next recommended check-up: {new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toLocaleDateString()}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
