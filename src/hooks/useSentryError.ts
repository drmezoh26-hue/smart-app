import * as Sentry from '@sentry/tanstackstart-react';
import { useRouter } from '@tanstack/react-router';
import { useEffect } from 'react';

export function useSentryErrorTracking() {
  const router = useRouter();

  useEffect(() => {
    // Track route changes
    const unsubscribe = router.subscribe('onResolved', () => {
      Sentry.addBreadcrumb({
        category: 'navigation',
        message: `Navigated to ${router.state.location.pathname}`,
        level: 'info'
      });
    });

    // Set user context based on auth state (implement with your auth)
    // Example:
    // const { user } = useAuth();
    // if (user) {
    //   Sentry.setUser({
    //     id: user.id,
    //     email: user.email,
    //     username: user.name,
    //   });
    // }

    return () => {
      unsubscribe();
    };
  }, [router]);
}

// usafe EXAMPLE
// import { createFileRoute } from '@tanstack/react-router';
// import * as Sentry from '@sentry/tanstackstart-react';
// import { useEffect } from 'react';

// export const Route = createFileRoute('/dashboard')({
//   component: DashboardComponent,
//   errorComponent: ({ error }) => {
//     useEffect(() => {
//       Sentry.captureException(error, {
//         tags: {
//           route: 'dashboard',
//         },
//       });
//     }, [error]);

//     return (
//       <div className="p-4">
//         <h1 className="text-red-600">Dashboard Error</h1>
//         <pre>{error?.message}</pre>
//       </div>
//     );
//   },
// });

// function DashboardComponent() {
//   // Set transaction for this component
//   useEffect(() => {
//     const transaction = Sentry.startTransaction({
//       name: 'Dashboard Load',
//       op: 'page-load',
//     });

//     return () => {
//       transaction.finish();
//     };
//   }, []);

//   return (
//     <div>
//       {/* Dashboard content */}
//     </div>
//   );
// }
