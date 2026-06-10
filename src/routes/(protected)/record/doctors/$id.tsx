// src/routes/record/doctors/$id.tsx
import { createFileRoute, Link } from '@tanstack/react-router';
import { format } from 'date-fns';

import { availableDays } from '@/components/available-doctor';
import { Icons } from '@/components/icons';
import { ProfileImage } from '@/components/profile-image';
import { RatingContainer } from '@/components/rating-container';
import { RecentAppointments } from '@/components/tables/recent-appointment';
import { getDoctorById } from '@/server/doctor';

import type { Appointment } from '../../../../types/interfaces';

export const Route = createFileRoute('/(protected)/record/doctors/$id')({
  loader: async ({ params }) => {
    const result = await getDoctorById({ data: { id: params.id } });
    if (!result.success) {
      throw new Error(result.error || 'Failed to load doctor');
    }
    return { doctor: result.data };
  },
  component: DoctorProfilePage
});

function DoctorProfilePage() {
  const { doctor } = Route.useLoaderData();

  if (!doctor) {
    return <div className='p-6 text-center text-red-600'>Doctor not found</div>;
  }

  const totalAppointment = doctor.totalAppointment || 0;

  return (
    <div className='flex h-full flex-col gap-6 rounded-xl bg-gray-100/60 px-3 py-6 lg:flex-row 2xl:px-5'>
      {/* LEFT COLUMN */}
      <div className='w-full lg:w-[70%]'>
        {/* Header Section */}
        <div className='flex flex-col gap-4 lg:flex-row'>
          {/* Profile Card */}
          <div className='flex flex-1 gap-4 rounded-md bg-blue-50 px-4 py-6'>
            <ProfileImage
              bgColor={doctor.colorCode ?? undefined}
              className='size-20'
              name={doctor.name}
              textClassName='text-4xl text-black'
              url={doctor.img ?? undefined}
            />

            <div className='flex w-2/3 flex-col justify-between gap-x-4'>
              <div className='flex items-center gap-4'>
                <h1 className='text=xl font-semibold uppercase'>{doctor.name}</h1>
              </div>
              <p className='text-gray-500 text-sm'>{doctor.address || 'No address information'}</p>

              <div className='mt-4 flex flex-wrap items-center justify-between gap-2 font-medium text-sm'>
                <div className='flex w-full text-base'>
                  <span>License #:</span>
                  <p className='font-semibold'>{doctor.licenseNumber}</p>
                </div>

                <div className='flex w-full items-center gap-2 md:w-1/3 lg:w-full 2xl:w-1/3'>
                  <Icons.briefcase className='text-lg' />
                  <span className='capitalize'>{doctor.specialization}</span>
                </div>
                <div className='flex w-full items-center gap-2 md:w-1/3 lg:w-full 2xl:w-1/3'>
                  <Icons.workspace className='text-lg' />
                  <span className='capitalize'>{doctor.type}</span>
                </div>
                <div className='flex w-full items-center gap-2 md:w-1/3 lg:w-full 2xl:w-1/3'>
                  <Icons.email className='text-lg' />
                  <span className='lowercase'>{doctor.email}</span>
                </div>
                <div className='flex w-full items-center gap-2 md:w-1/3 lg:w-full 2xl:w-1/3'>
                  <Icons.phone className='text-lg' />
                  <span>{doctor.phone}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Stats Cards */}
          <div className='flex flex-1 flex-wrap justify-between gap-4'>
            <div className='doctorCard'>
              <Icons.briefcase className='size-5' />
              <div>
                <h1 className='font-serif text-xl'>{totalAppointment}</h1>
                <span className='text-gray-500 text-sm'>Appointments</span>
              </div>
            </div>
            <div className='doctorCard'>
              <Icons.calendar className='size-5' />
              <div>
                <h1 className='font-serif text-xl'>{doctor.workingDays?.length || 0}</h1>
                <span className='text-gray-500 text-sm'>Working Days</span>
              </div>
            </div>

            <div className='doctorCard'>
              <Icons.time className='size-5' />
              <div>
                <h1 className='font-serif text-xl'>{availableDays({ data: doctor.workingDays || [] })}</h1>
                <span className='text-gray-500 text-sm'>Working Hours</span>
              </div>
            </div>
            <div className='doctorCard'>
              <Icons.calendar className='size-5' />
              <div>
                <h1 className='font-serif text-xl'>{format(new Date(doctor.createdAt), 'yyyy-MM-dd')}</h1>
                <span className='text-gray-500 text-sm'>Joined Date</span>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Appointments */}
        <div className='mt-6 rounded-e-xl bg-white p-4'>
          <RecentAppointments data={(doctor.appointments as unknown as Appointment[]) || []} />
        </div>
      </div>

      {/* RIGHT COLUMN */}
      <div className='flex w-full flex-col gap-4 lg:w-[30%]'>
        <div className='rounded-md bg-white p-4'>
          <h1 className='font-semibold text-xl'>Quick Links</h1>

          <div className='mt-8 flex flex-wrap gap-4 text-gray-500 text-sm'>
            <Link
              className='rounded-md bg-yellow-50 p-3 hover:underline'
              search={{ id: doctor.id }}
              to='/record/appointments'
            >
              Doctor Appointments
            </Link>

            <Link
              className='rounded-md bg-purple-50 p-3 hover:underline'
              to='.'
            >
              Apply for Leave
            </Link>
          </div>
        </div>

        <RatingContainer id={doctor.id} />
      </div>
    </div>
  );
}
