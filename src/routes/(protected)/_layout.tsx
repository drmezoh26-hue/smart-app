import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';

import { getSession } from '@/lib/auth/functions';

export const Route = createFileRoute('/(protected)/_layout')({
  beforeLoad: async ({ location }) => {
    // Validate session credentials directly within the route loading phase
    const session = await getSession();
    if (!session) {
      throw redirect({
        to: '/sign-in',
        search: {
          redirect: location.href
        }
      });
    }
    return { session };
  },
  component: ProtectedLayoutComponent
});

function ProtectedLayoutComponent() {
  return (
    <div className='flex min-h-screen bg-slate-50'>
      <aside className='w-64 border-slate-200 border-r bg-white'>{/* Navigation layout items go here */}</aside>
      <main className='flex-1 p-8'>
        <Outlet />
      </main>
    </div>
  );
}
