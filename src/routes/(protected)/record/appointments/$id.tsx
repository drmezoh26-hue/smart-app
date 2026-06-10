// src/routes/record/appointments/$id.tsx
import { createFileRoute, useSearch } from '@tanstack/react-router';
import { z } from 'zod';

import { AppointmentDetails } from '@/components/appointment/appointment-details';
import { AppointmentQuickLinks } from '@/components/appointment/appointment-quick-links';
import { BillsContainer } from '@/components/appointment/bills-container';
import { ChartContainer } from '@/components/appointment/chart-container';
import { DiagnosisContainer } from '@/components/appointment/diagnosis-container';
import { PatientDetailsCard } from '@/components/appointment/patient-details-card';
import { PaymentContainer } from '@/components/appointment/payment-container';
import { VitalSigns } from '@/components/appointment/vital-signs';
import { MedicalHistoryContainer } from '@/components/medical-history-container';
import { getAppointmentWithMedicalRecords } from '@/server/appointment';

const searchParamsSchema = z.object({
  cat: z.string().optional().default('charts')
});

export const Route = createFileRoute('/(protected)/record/appointments/$id')({
  validateSearch: searchParamsSchema,
  loader: async ({ params }) => {
    const result = await getAppointmentWithMedicalRecords({
      data: {
        id: params.id
      }
    });

    if (!result.success) {
      throw new Error(result.message || 'Failed to load appointment');
    }

    return { appointment: result.data };
  },
  component: AppointmentDetailsPage
});

function AppointmentDetailsPage() {
  const { appointment } = Route.useLoaderData();
  const search = useSearch({ from: '/(protected)/record/appointments/$id' });
  const category = search.cat || 'charts';

  if (!appointment) {
    return (
      <div className='p-6'>
        <p className='text-red-600'>Appointment not found or failed to load data.</p>
      </div>
    );
  }

  const { id: appointmentId, patientId, doctorId, appointmentDate, note, time, patient } = appointment;

  return (
    <div className='flex min-h-screen w-full flex-col-reverse gap-10 p-6 lg:flex-row'>
      {/* LEFT COLUMN - Main Content */}
      <div className='flex w-full flex-col gap-6 lg:w-[65%]'>
        {category === 'charts' && <ChartContainer id={patientId} />}

        {category === 'appointments' && (
          <>
            <AppointmentDetails
              appointmentDate={new Date(appointmentDate)}
              id={appointmentId}
              notes={note ?? undefined}
              patientId={patientId}
              time={time}
            />
            <VitalSigns
              doctorId={doctorId}
              id={appointmentId.toString()}
              patientId={patientId}
            />
          </>
        )}

        {category === 'diagnosis' && (
          <DiagnosisContainer
            doctorId={doctorId}
            id={appointmentId.toString()}
            patientId={patientId}
          />
        )}

        {category === 'medical-history' && (
          <MedicalHistoryContainer
            id={appointmentId}
            patientId={patientId}
          />
        )}

        {category === 'billing' && <BillsContainer id={appointmentId.toString()} />}

        {category === 'payments' && <PaymentContainer patientId={patientId} />}
      </div>

      {/* RIGHT COLUMN - Sidebar */}
      <div className='flex-1 space-y-6'>
        <AppointmentQuickLinks staffId={doctorId} />
        {patient ? <PatientDetailsCard data={patient} /> : <p className='text-gray-500'>No patient data available.</p>}
      </div>
    </div>
  );
}
