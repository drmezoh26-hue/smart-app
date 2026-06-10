// src/routes/patient/registration.tsx
import { createFileRoute, redirect } from '@tanstack/react-router';
import { Suspense } from 'react';

import { PatientForm } from '@/components/new-patient';
import { Skeleton } from '@/components/ui/skeleton';
import { getSession } from '@/lib/auth/functions';
import { getPatientById } from '@/server/patient';

import type { Patient } from '../../../types/interfaces';

export const Route = createFileRoute('/(protected)/patient/registration')({
  beforeLoad: async () => {
    const session = await getSession();
    if (!session?.user) {
      throw redirect({ to: '/sign-in' });
    }
  },
  loader: async () => {
    const session = await getSession();
    const userId = session?.user?.id;

    if (userId) {
      const result = await getPatientById({ data: { id: userId } });
      return { patient: result.success ? result.data : null };
    }
    return { patient: null };
  },
  component: RegistrationPage,
  pendingComponent: () => (
    <div className='flex h-full w-full justify-center'>
      <div className='relative w-full max-w-6xl pb-10'>
        <Skeleton className='h-200 w-full rounded-xl' />
      </div>
    </div>
  )
});

function RegistrationPage() {
  const { patient } = Route.useLoaderData();
  const hasPatient = !!patient;

  return (
    <div className='flex h-full w-full justify-center'>
      <div className='relative w-full max-w-6xl pb-10'>
        <Suspense fallback={<Skeleton className='h-[800px] w-full rounded-xl' />}>
          <PatientForm
            initialData={(patient as unknown as Patient) || undefined}
            type={!hasPatient ? 'create' : 'update'}
          />
        </Suspense>
      </div>
    </div>
  );
}
