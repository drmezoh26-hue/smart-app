import { adminClient, customSessionClient, inferAdditionalFields } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

import type { auth } from '@/lib/auth';
import { env } from '@/lib/env';

import { ac, roles } from './roles';

export const authClient = createAuthClient({
  baseURL: env.VITE_BASE_URL,
  plugins: [
    adminClient({
      ac,
      roles
    }),
    customSessionClient<typeof auth>(),
    inferAdditionalFields<typeof auth>()
  ]
});

export type Session = typeof authClient.$Infer.Session;

export const { signIn, signOut, useSession, changePassword } = authClient;
export type UserClient = Session['user'];
