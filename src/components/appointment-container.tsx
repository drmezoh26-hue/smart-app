import { createServerFn } from '@tanstack/react-start';

import { getAllDoctors } from '#/server/doctor';
import { getPatientById } from '#/server/patient';

import { BookAppointment } from './forms/book-appointment';

interface AppointmentContainerProps {
  id: string;
}

export const getPatientData = createServerFn({ method: 'GET' })
  .validator((id: string) => id)
  .handler(async ({ data: id }) => {
    const patient = await getPatientById({ data: { id } });
    const doctorsResponse = await getAllDoctors({ data: { limit: 10 } });
    return { patient, doctors: doctorsResponse.success ? doctorsResponse.data : [] };
  });

export async function AppointmentContainer({ id }: AppointmentContainerProps) {
  const { patient, doctors } = await getPatientData({ data: id });

  if (!patient || !doctors) {
    return (
      <div className='rounded-lg bg-red-50 p-4 text-red-600'>Failed to load appointment data. Please try again.</div>
    );
  }

  return (
    <div className='container mx-auto p-4'>
      <BookAppointment
        data={patient}
        doctors={doctors}
      />
    </div>
  );
}
