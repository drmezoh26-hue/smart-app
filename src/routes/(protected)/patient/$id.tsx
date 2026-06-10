// src/routes/patient/$patientId.tsx
import { createFileRoute, Link, useParams, useSearch } from '@tanstack/react-router';
import { format } from 'date-fns';
import { Suspense } from 'react';

import { MedicalHistoryContainer } from '@/components/medical-history-container';
import { PatientRatingContainer } from '@/components/patient-rating-container';
import { ProfileImage } from '@/components/profile-image';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { getSession } from '@/lib/auth/functions';
import { getPatientFullDataById } from '@/server/patient';

// Search params type
interface PatientSearchParams {
  cat?: string;
}

export const Route = createFileRoute('/(protected)/patient/$id')({
  validateSearch: (search: Record<string, unknown>): PatientSearchParams => ({
    cat: (search.cat as string) || 'medical-history'
  }),
  loader: async ({ params }) => {
    const session = await getSession();
    let patientId = params.id;

    // Handle "self" reference
    if (patientId === 'self') {
      if (!session?.user?.id) {
        throw new Error('Not authenticated');
      }
      patientId = session.user.id;
    }

    const result = await getPatientFullDataById({ data: { identifier: patientId } });
    return { patient: result.success ? result.data : null, patientId };
  },
  component: PatientProfile,
  pendingComponent: PatientProfileSkeleton,
  errorComponent: ({ error }) => (
    <div className='flex h-full items-center justify-center rounded-lg bg-red-50 p-8'>
      <div className='text-center'>
        <h2 className='mb-2 font-semibold text-red-600 text-xl'>Failed to load patient data</h2>
        <p className='text-gray-600'>{error.message}</p>
      </div>
    </div>
  )
});

function PatientProfile() {
  const { id: routePatientId } = useParams({ from: '/(protected)/patient/$id' });
  const search = useSearch({ from: '/(protected)/patient/$id' });
  const { patient } = Route.useLoaderData();
  const cat = search.cat || 'medical-history';

  const SmallCard = ({ label, value }: { label: string; value: string }) => (
    <div className='w-full md:w-1/3'>
      <span className='text-gray-500 text-sm'>{label}</span>
      <p className='text-gray-800 text-sm capitalize md:text-base'>{value || 'N/A'}</p>
    </div>
  );

  if (!patient) {
    return <div className='rounded-lg bg-yellow-50 p-8 text-center text-yellow-600'>Patient not found</div>;
  }

  return (
    <div className='flex h-full flex-col gap-6 rounded-xl bg-gray-100/60 px-3 py-6 lg:flex-row 2xl:p-6'>
      {/* LEFT COLUMN - Main Content */}
      <div className='w-full xl:w-3/4'>
        {/* Profile Header Section */}
        <div className='flex w-full flex-col gap-4 lg:flex-row'>
          {/* Profile Card */}
          <Card className='flex w-full flex-col items-center rounded-xl border-none bg-white p-4 lg:w-[30%]'>
            <ProfileImage
              bgColor={patient.colorCode ?? ''}
              className='h-20 w-20 md:flex'
              name={`${patient.firstName} ${patient.lastName}`}
              textClassName='text-3xl'
              url={patient.img ?? ''}
            />
            <h1 className='mt-2 font-semibold text-2xl'>
              {patient.firstName} {patient.lastName}
            </h1>
            <span className='text-gray-500 text-sm'>{patient.email}</span>

            <div className='mt-4 flex w-full items-center justify-center gap-2'>
              <div className='w-1/2 space-y-1 text-center'>
                <p className='font-medium text-xl'>{patient.totalAppointments || 0}</p>
                <span className='text-gray-500 text-xs'>Appointments</span>
              </div>
            </div>
          </Card>

          {/* Details Card */}
          <Card className='w-full space-y-6 rounded-xl border-none bg-white p-6 lg:w-[70%]'>
            {/* Row 1 */}
            <div className='flex flex-col gap-y-4 md:flex-row md:flex-wrap md:items-center md:gap-x-0 xl:justify-between'>
              <SmallCard
                label='Gender'
                value={patient.gender?.toLowerCase() ?? ''}
              />
              <SmallCard
                label='Date of Birth'
                value={patient.dateOfBirth ? format(new Date(patient.dateOfBirth), 'yyyy-MM-dd') : 'N/A'}
              />
              <SmallCard
                label='Phone Number'
                value={patient.phone ?? 'N/A'}
              />
            </div>

            {/* Row 2 */}
            <div className='flex flex-col gap-y-4 md:flex-row md:flex-wrap md:items-center md:gap-x-0 xl:justify-between'>
              <SmallCard
                label='Marital Status'
                value={patient.maritalStatus ?? 'N/A'}
              />
              <SmallCard
                label='Blood Group'
                value={patient.bloodGroup?.replace('_', ' ') ?? 'N/A'}
              />
              <SmallCard
                label='Address'
                value={patient.address ?? 'N/A'}
              />
            </div>

            {/* Row 3 */}
            <div className='flex flex-col gap-y-4 md:flex-row md:flex-wrap md:items-center md:gap-x-0 xl:justify-between'>
              <SmallCard
                label='Contact Person'
                value={patient.emergencyContactName ?? 'N/A'}
              />
              <SmallCard
                label='Emergency Contact'
                value={patient.emergencyContactNumber ?? 'N/A'}
              />
              <SmallCard
                label='Last Visit'
                value={patient.lastVisit ? format(new Date(patient.lastVisit), 'yyyy-MM-dd') : 'No last visit'}
              />
            </div>
          </Card>
        </div>

        {/* Dynamic Content Section */}
        <div className='mt-10'>
          {cat === 'medical-history' && (
            <Suspense fallback={<MedicalHistorySkeleton />}>
              <MedicalHistoryContainer
                id={'0'}
                patientId={routePatientId === 'self' ? patient.id : routePatientId}
              />
            </Suspense>
          )}

          {cat === 'payments' && (
            <div className='rounded-lg bg-white p-6 text-center text-gray-500'>Payment history coming soon...</div>
          )}

          {cat === 'appointments' && (
            <div className='rounded-lg bg-white p-6 text-center text-gray-500'>Appointment history coming soon...</div>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN - Sidebar */}
      <div className='w-full xl:w-1/3'>
        {/* Quick Links Card */}
        <div className='mb-8 rounded-md bg-white p-4'>
          <h1 className='font-semibold text-xl'>Quick Links</h1>

          <div className='mt-4 flex flex-wrap gap-4 text-gray-500 text-xs'>
            <Link
              className='rounded-md bg-yellow-50 p-3 hover:underline'
              search={{ id: patient.id }}
              to={'/record/appointments'}
            >
              Patient's Appointments
            </Link>
            <Link
              className='rounded-md bg-purple-50 p-3 hover:underline'
              params={{ id: routePatientId }}
              search={{ cat: 'medical-history' }}
              to='/patient/$id'
            >
              Medical Records
            </Link>
            <Link
              className='rounded-md bg-violet-100 p-3'
              params={{ id: routePatientId }}
              search={{ cat: 'payments' }}
              to='/patient/$id'
            >
              Medical Bills
            </Link>
            <Link
              className='rounded-md bg-pink-50 p-3'
              search={{ locale: 'en' }}
              to='/'
            >
              Dashboard
            </Link>
            <Link
              className='rounded-md bg-rose-100 p-3'
              to='.'
            >
              Lab Test & Result
            </Link>
            {routePatientId === 'self' && (
              <Link
                className='rounded-md bg-black/10 p-3'
                to='/patient/registration'
              >
                Edit Information
              </Link>
            )}
          </div>
        </div>

        {/* Ratings Section */}
        <Suspense fallback={<RatingsSkeleton />}>
          <PatientRatingContainer id={routePatientId === 'self' ? patient.id : routePatientId} />
        </Suspense>
      </div>
    </div>
  );
}

// Skeleton Components
function PatientProfileSkeleton() {
  return (
    <div className='flex h-full flex-col gap-6 rounded-xl bg-gray-100/60 px-3 py-6 lg:flex-row 2xl:p-6'>
      <div className='w-full xl:w-3/4'>
        <div className='flex w-full flex-col gap-4 lg:flex-row'>
          <Skeleton className='h-64 w-full rounded-xl lg:w-[30%]' />
          <Skeleton className='h-64 w-full rounded-xl lg:w-[70%]' />
        </div>
        <div className='mt-10'>
          <Skeleton className='h-96 w-full rounded-xl' />
        </div>
      </div>
      <div className='w-full xl:w-1/3'>
        <Skeleton className='mb-8 h-48 w-full rounded-md' />
        <Skeleton className='h-96 w-full rounded-md' />
      </div>
    </div>
  );
}

function MedicalHistorySkeleton() {
  return (
    <div className='space-y-4'>
      <Skeleton className='h-8 w-48' />
      <Skeleton className='h-32 w-full' />
      <Skeleton className='h-32 w-full' />
      <Skeleton className='h-32 w-full' />
    </div>
  );
}

function RatingsSkeleton() {
  return (
    <div className='space-y-3'>
      {[1, 2, 3, 4].map(i => (
        <Skeleton
          className='h-24 w-full rounded-lg'
          key={i}
        />
      ))}
    </div>
  );
}
