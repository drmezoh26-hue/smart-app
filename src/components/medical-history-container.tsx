'use client';

import { useQuery } from '@tanstack/react-query';

import { getMedicalRecordById, getMedicalRecords } from '#/server/medical-record';

import { type ExtendedMedicalHistory, MedicalHistory } from './medical-history';
import { Skeleton } from './ui/skeleton';

interface DataProps {
  id: string;
  patientId: string;
}

export const MedicalHistoryContainer = ({ patientId }: DataProps) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['medical-history', patientId],
    queryFn: () => getMedicalRecords({ data: { patientId } }),
    enabled: !!patientId
  });

  if (isLoading) {
    return (
      <div className='space-y-4'>
        <Skeleton className='h-8 w-48' />
        <div className='space-y-3'>
          {[1, 2, 3].map(i => (
            <Skeleton
              className='h-32 w-full'
              key={i}
            />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className='rounded-lg bg-red-50 p-4 text-red-600 dark:bg-red-950/30 dark:text-red-400'>
        Failed to load medical history. Please try again.
      </div>
    );
  }

  const formattedData: ExtendedMedicalHistory[] = (data?.data || []).map(record => ({
    ...record,
    // Map the API response fields to the expected ExtendedMedicalHistory interface
    diagnosis: record.diagnoses || [],
    labTest: record.labTests || []
  })) as unknown as ExtendedMedicalHistory[];

  return (
    <MedicalHistory
      data={formattedData}
      isShowProfile={false}
    />
  );
};

// Server component version
export async function MedicalHistoryContainerServer({ id }: DataProps) {
  const result = await getMedicalRecordById({ data: { id } });

  const data = Array.isArray(result?.data) ? result.data : result?.data ? [result.data] : [];

  return (
    <MedicalHistory
      data={data as unknown as ExtendedMedicalHistory[]}
      isShowProfile={false}
    />
  );
}
