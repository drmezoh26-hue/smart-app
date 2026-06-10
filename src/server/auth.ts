// server-functions/auth.ts
import { createServerFn } from '@tanstack/react-start';

import { getSession } from '@/lib/auth/functions';
import { prisma } from '@/lib/db';

export const getUserRole = createServerFn({ method: 'GET' }).handler(async () => {
  const session = await getSession();

  if (!session?.user) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    include: {
      doctorProfile: true,
      staffProfile: true
    }
  });

  if (user?.doctorProfile) {
    return 'DOCTOR';
  }

  if (user?.staffProfile) {
    return user.staffProfile.role;
  }

  return 'PATIENT';
});
