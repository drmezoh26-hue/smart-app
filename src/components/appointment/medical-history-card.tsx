'use client';

import { format } from 'date-fns';

import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import type { Diagnosis, Doctor } from '@/prisma/client';

interface ExtendedMedicalRecord extends Diagnosis {
  doctor: Doctor;
}

interface MedicalHistoryCardProps {
  record: ExtendedMedicalRecord;
  index: number;
}

export const MedicalHistoryCard = ({ record, index }: MedicalHistoryCardProps) => {
  return (
    <Card className='shadow-none'>
      <div className='space-y-6 pt-4'>
        <div className='flex justify-between gap-x-6'>
          <div>
            <span className='text-gray-500 text-sm'>Appointment ID</span>
            <p className='font-medium text-xl'>#{record.patientId}</p>
          </div>

          {index === 0 && (
            <Badge
              className='bg-blue-100 text-blue-600'
              variant='secondary'
            >
              Recent
            </Badge>
          )}

          <div>
            <span className='text-gray-500 text-sm'>Date</span>
            <p className='font-medium text-xl'>{format(new Date(record.createdAt), 'MMM d, yyyy')}</p>
          </div>
        </div>

        <Separator />

        <div>
          <span className='text-gray-500 text-sm'>Diagnosis</span>
          <p className='text-lg text-muted-foreground'>{record.diagnosis}</p>
        </div>

        <Separator />

        <div>
          <span className='text-gray-500 text-sm'>Symptoms</span>
          <p className='text-lg text-muted-foreground'>{record.symptoms}</p>
        </div>

        <Separator />

        {record.notes && (
          <>
            <div>
              <span className='text-gray-500 text-sm'>Additional Note</span>
              <p className='text-lg text-muted-foreground'>{record.notes}</p>
            </div>
            <Separator />
          </>
        )}

        <div>
          <span className='text-gray-500 text-sm'>Doctor</span>
          <div>
            <p className='text-lg text-muted-foreground'>{record.doctor?.name}</p>
            <span className='text-gray-500 text-sm'>{record.doctor?.specialization}</span>
          </div>
        </div>
      </div>
    </Card>
  );
};
