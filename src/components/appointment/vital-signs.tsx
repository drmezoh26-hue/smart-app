'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';

import { AddVitalSigns } from '@/components/dialogs/add-vital-signs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { useSession } from '@/lib/auth/client';
import { calculateBMI } from '@/utils';

interface VitalSignsProps {
  id: string;
  patientId: string;
  doctorId: string;
  medicalId?: string;
  appointmentId?: string;
}

interface VitalSignItem {
  id: string;
  bodyTemperature: number | null;
  systolic: number | null;
  diastolic: number | null;
  heartRate: number | null;
  weight: number | null;
  height: number | null;
  respiratoryRate: number | null;
  oxygenSaturation: number | null;
  createdAt: Date;
}

const VitalSignCard = ({ label, value, unit }: { label: string; value: string | number | null; unit?: string }) => (
  <div className='w-full'>
    <p className='font-medium text-lg xl:text-xl'>
      {value || 'N/A'} {unit && <span className='text-gray-500 text-sm'>{unit}</span>}
    </p>
    <p className='text-gray-500 text-sm xl:text-base'>{label}</p>
  </div>
);

export const VitalSigns = ({ id, patientId, doctorId, medicalId, appointmentId }: VitalSignsProps) => {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const isPatient = session?.user?.role?.toLowerCase() === 'patient';

  const { data, isLoading, error } = useQuery({
    queryKey: ['vital-signs', id],
    queryFn: async () => {
      const { getVitalSignsByAppointment } = await import('@/server/medical');
      return getVitalSignsByAppointment({ data: { appointmentId: id.toString() } });
    },
    enabled: !!id
  });

  const handleSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ['vital-signs', id.toString()] });
    queryClient.invalidateQueries({ queryKey: ['vital-signs-charts', patientId] });
  };

  if (isLoading) {
    return (
      <Card id='vital-signs'>
        <CardHeader>
          <Skeleton className='h-6 w-32' />
        </CardHeader>
        <CardContent className='space-y-4'>
          <Skeleton className='h-32 w-full' />
          <Skeleton className='h-32 w-full' />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card id='vital-signs'>
        <CardContent className='py-8 text-center text-red-600'>Failed to load vital signs data</CardContent>
      </Card>
    );
  }
  const vitals = data?.vitalSigns || [];
  const medicalRecordId = data?.medicalRecordId || medicalId;

  return (
    <Card id='vital-signs'>
      <CardHeader className='flex flex-row items-center justify-between'>
        <CardTitle>Vital Signs</CardTitle>
        {!isPatient && medicalRecordId && (
          <AddVitalSigns
            appointmentId={appointmentId || id.toString()}
            doctorId={doctorId}
            medicalId={medicalRecordId}
            onSuccess={handleSuccess}
            patientId={patientId}
          />
        )}
      </CardHeader>

      <CardContent className='space-y-4'>
        {vitals.length === 0 ? (
          <div className='py-8 text-center text-gray-500'>No vital signs recorded yet</div>
        ) : (
          vitals.map((vital: VitalSignItem) => {
            const { bmi, status, colorCode } = calculateBMI(vital.weight || 0, vital.height || 0);

            return (
              <div
                className='space-y-4'
                key={vital.id}
              >
                <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
                  <VitalSignCard
                    label='Body Temperature'
                    unit='°C'
                    value={vital.bodyTemperature}
                  />
                  <VitalSignCard
                    label='Blood Pressure'
                    unit='mmHg'
                    value={vital.systolic && vital.diastolic ? `${vital.systolic}/${vital.diastolic}` : null}
                  />
                  <VitalSignCard
                    label='Heart Rate'
                    unit='bpm'
                    value={vital.heartRate}
                  />
                </div>

                <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
                  <VitalSignCard
                    label='Weight'
                    unit='kg'
                    value={vital.weight}
                  />
                  <VitalSignCard
                    label='Height'
                    unit='cm'
                    value={vital.height}
                  />

                  <div className='w-full'>
                    <div className='flex items-center gap-x-2'>
                      <p className='font-medium text-lg xl:text-xl'>{bmi}</p>
                      <span
                        className='font-medium text-sm'
                        style={{ color: colorCode }}
                      >
                        ({status})
                      </span>
                    </div>
                    <p className='text-gray-500 text-sm xl:text-base'>BMI</p>
                  </div>
                </div>

                <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
                  <VitalSignCard
                    label='Respiratory Rate'
                    value={vital.respiratoryRate || 'N/A'}
                  />
                  <VitalSignCard
                    label='Oxygen Saturation'
                    unit='%'
                    value={vital.oxygenSaturation || 'N/A'}
                  />
                  <VitalSignCard
                    label='Reading Date'
                    value={format(new Date(vital.createdAt), 'MMM d, yyyy hh:mm a')}
                  />
                </div>
                <Separator className='mt-4' />
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
};
