import { getRequestHeaders } from '@tanstack/react-start/server';

import { auth } from '@/lib/auth'; // Adjust this to point to your better-auth file
import type { Roles } from '@/types/globals';

/**
 * Checks if the current authenticated session matches a given role.
 */
export const checkRole = async (role: Roles) => {
  const headers = getRequestHeaders();
  const session = await auth.api.getSession({ headers });

  // Better Auth stores custom metadata/roles directly on the user object
  return session?.user?.role?.toLowerCase() === role.toLowerCase();
};

/**
 * Retrieves the current session's role, defaulting to 'patient'.
 */
export const getRole = async () => {
  const headers = getRequestHeaders();
  const session = await auth.api.getSession({ headers });

  const role = session?.user?.role?.toLowerCase() || 'patient';

  return role;
};
