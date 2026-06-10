import { queryOptions, useQuery, useSuspenseQuery } from '@tanstack/react-query';

import { authClient } from '@/lib/auth/client'; // Your Better Auth client

export const authQueryKeys = {
  session: ['session']
};

export function getAuthSessionQueryOptions() {
  return queryOptions({
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
    refetchOnReconnect: 'always',
    refetchOnWindowFocus: 'always',
    refetchOnMount: false,
    queryKey: authQueryKeys.session,
    queryFn: async () => {
      const { data, error } = await authClient.getSession();
      if (error) throw error;
      return data;
    },
    retry: 3,
    retryDelay: attemptIndex => Math.min(1000 * 2 ** attemptIndex, 3000)
  });
}

export type AuthSessionResult = Awaited<ReturnType<typeof authClient.getSession>>['data'];

export function useAuth() {
  const { data: session, isPending } = useQuery(getAuthSessionQueryOptions());
  return {
    isPending,
    user: session?.user,
    session: session ?? null
  };
}

export function useAuthSuspense() {
  const { data: session } = useSuspenseQuery(getAuthSessionQueryOptions());
  return {
    user: session?.user,
    session: session
  };
}
