// src/routes/admin/system-settings.tsx
import { createFileRoute, redirect, useSearch } from '@tanstack/react-router';
import { Suspense } from 'react';

import { SettingsQuickLinks } from '@/components/settings/quick-link-settings';
import { ServiceSettings } from '@/components/settings/services-settings';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { getSession } from '@/lib/auth/functions';

import { Button } from '../../../components/ui/button';

// Search params type
interface SettingsSearchParams {
  cat?: string;
}

export const Route = createFileRoute('/(protected)/admin/system-settings')({
  validateSearch: (search: Record<string, unknown>): SettingsSearchParams => ({
    cat: (search.cat as string) || 'services'
  }),
  beforeLoad: async () => {
    const session = await getSession();
    const role = session?.user?.role?.toLowerCase();

    if (!session) {
      throw redirect({ to: '/sign-in' });
    }

    // Only admin and authorized staff can access settings
    if (role !== 'admin' && role !== 'staff') {
      throw redirect({ to: role === 'doctor' ? '/doctor' : role === 'patient' ? '/patient' : '/' });
    }
  },
  component: SystemSettingsPage,
  pendingComponent: () => (
    <div className='flex min-h-screen w-full flex-col gap-10 p-6 lg:flex-row'>
      <div className='w-full lg:w-[70%]'>
        <Card className='rounded-xl shadow-none'>
          <Skeleton className='h-150 w-full' />
        </Card>
      </div>
      <div className='w-full space-y-6'>
        <Skeleton className='h-64 w-full rounded-xl' />
      </div>
    </div>
  )
});

function SystemSettingsPage() {
  const search = useSearch({ from: '/(protected)/admin/system-settings' });
  const category = search.cat || 'services';

  const renderSettingsContent = () => {
    switch (category) {
      case 'services':
        return <ServiceSettings />;
      case 'appointment':
        return (
          <Card className='rounded-xl shadow-none'>
            <div className='p-6'>
              <h2 className='mb-4 font-semibold text-xl'>Payment Methods</h2>
              <p className='text-gray-500'>Payment method settings coming soon...</p>
            </div>
          </Card>
        );
      case 'medical-history':
        return (
          <Card className='rounded-xl shadow-none'>
            <div className='p-6'>
              <h2 className='mb-4 font-semibold text-xl'>Medical History Settings</h2>
              <p className='text-gray-500'>Medical history configuration coming soon...</p>
            </div>
          </Card>
        );
      case 'users':
        return (
          <Card className='rounded-xl shadow-none'>
            <div className='p-6'>
              <h2 className='mb-4 font-semibold text-xl'>User Management</h2>
              <p className='text-gray-500'>User management settings coming soon...</p>
            </div>
          </Card>
        );
      case 'system':
        return (
          <Card className='rounded-xl shadow-none'>
            <div className='p-6'>
              <h2 className='mb-4 font-semibold text-xl'>System Configuration</h2>
              <p className='text-gray-500'>System settings coming soon...</p>
            </div>
          </Card>
        );
      default:
        return <ServiceSettings />;
    }
  };

  return (
    <div className='flex min-h-screen w-full flex-col gap-10 p-6 lg:flex-row'>
      {/* Main Content Area */}
      <div className='w-full lg:w-[70%]'>
        <Suspense
          fallback={
            <Card className='roundeh-150ow-none'>
              <Skeleton className='h-[600px] w-full' />
            </Card>
          }
        >
          {renderSettingsContent()}
        </Suspense>
      </div>

      {/* Sidebar with Quick Links */}
      <div className='w-full space-y-6 lg:w-auto lg:min-w-70'>
        <Suspense fallback={<Skeleton className='h-64 w-full rounded-xl' />}>
          <SettingsQuickLinks />
        </Suspense>

        {/* Additional Info Card */}
        <Card className='rounded-xl bg-linear-to-r from-blue-50 to-indigo-50 p-4 shadow-none'>
          <h3 className='mb-2 font-semibold text-gray-700'>Need Help?</h3>
          <p className='text-gray-600 text-sm'>Contact system administrator for assistance with advanced settings.</p>
          <Button
            className='mt-3 w-full'
            size='sm'
            variant='outline'
          >
            Contact Support
          </Button>
        </Card>
      </div>
    </div>
  );
}
