'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import { AddDiagnosis } from '@/components/dialogs/add-diagnosis';
import { NoDataFound } from '@/components/no-data-found';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useSession } from '@/lib/auth/client';

import { MedicalHistoryCard } from './medical-history-card';

interface DiagnosisContainerProps {
  patientId: string;
  doctorId: string;
  id: string;
}

export const DiagnosisContainer = ({ patientId, doctorId, id }: DiagnosisContainerProps) => {
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const isPatient = session?.user?.role?.toLowerCase() === 'patient';

  const { data, isLoading, error } = useQuery({
    queryKey: ['diagnosis', id],
    queryFn: async () => {
      const { getDiagnosisByAppointment } = await import('@/server/medical');
      return getDiagnosisByAppointment({ data: { appointmentId: id } });
    },
    enabled: !!id
  });

  const handleSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ['diagnosis', id] });
    queryClient.invalidateQueries({ queryKey: ['medical-records', patientId] });
  };

  if (isLoading) {
    return (
      <div className='space-y-4'>
        <Skeleton className='h-8 w-48' />
        <Skeleton className='h-32 w-full' />
        <Skeleton className='h-32 w-full' />
      </div>
    );
  }

  if (error) {
    return <div className='rounded-lg bg-red-50 p-4 text-center text-red-600'>Failed to load diagnosis data</div>;
  }

  const diagnosis = data?.diagnosis || [];
  const medicalRecordId = data?.medicalRecordId;

  if (diagnosis.length === 0) {
    return (
      <div className='flex flex-col items-center justify-center py-20'>
        <NoDataFound note='No diagnosis found' />
        {!isPatient && medicalRecordId && (
          <AddDiagnosis
            appointmentId={id}
            doctorId={doctorId}
            medicalId={medicalRecordId}
            onSuccess={handleSuccess}
            patientId={patientId}
          />
        )}
      </div>
    );
  }

  return (
    <section className='space-y-6'>
      <Card>
        <CardHeader className='flex flex-row items-center justify-between'>
          <CardTitle>Medical Records</CardTitle>
          {!isPatient && medicalRecordId && (
            <AddDiagnosis
              appointmentId={id}
              doctorId={doctorId}
              medicalId={medicalRecordId}
              onSuccess={handleSuccess}
              patientId={patientId}
            />
          )}
        </CardHeader>

        <CardContent className='space-y-8'>
          {diagnosis.map((record, index) => (
            <MedicalHistoryCard
              index={index}
              key={record.id}
              record={record}
            />
          ))}
        </CardContent>
      </Card>
    </section>
  );
};
