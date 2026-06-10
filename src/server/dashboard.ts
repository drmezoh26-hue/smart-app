import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import { getSession } from '#/lib/auth/functions'; // Adjust based on your auth module path
import db from '#/lib/db'; // Unified database reference
import { Prisma } from '@/prisma/client';

const getAppointmentStatsSchema = z.object({
  userId: z.string().optional(),
  year: z.number().optional()
});

export const getAppointmentStats = createServerFn({ method: 'GET' })
  .validator(getAppointmentStatsSchema)
  .handler(async ({ data: input }) => {
    try {
      const session = await getSession();

      if (!session) {
        return { success: false, message: 'Unauthorized', status: 401 };
      }

      const year = input.year || new Date().getFullYear();
      const userId = input.userId || session.user.id;
      const userRole = session.user.role;

      // Safe date ranges for calendar year boundaries
      const startDate = new Date(year, 0, 1);
      const endDate = new Date(year + 1, 0, 1);

      // Raw SQL optimizing query targeting aggregate index configurations
      const appointments = await db.$queryRaw<Array<{ month: number; total: bigint; completed: bigint }>>`
        SELECT
          EXTRACT(MONTH FROM appointment_date)::int as month,
          COUNT(*)::bigint as total,
          COUNT(CASE WHEN status = 'COMPLETED' THEN 1 END)::bigint as completed
        FROM appointments
        WHERE
          appointment_date >= ${startDate}::date
          AND appointment_date < ${endDate}::date
          ${userRole === 'doctor' ? Prisma.sql`AND doctor_id = ${userId}` : Prisma.empty}
          ${userRole === 'patient' ? Prisma.sql`AND patient_id = ${userId}` : Prisma.empty}
        GROUP BY EXTRACT(MONTH FROM appointment_date)
        ORDER BY month ASC
      `;

      // Define internal structural keys
      const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

      const chartData = monthLabels.map((name, index) => {
        const targetMonth = index + 1;
        const monthData = appointments.find(a => Number(a.month) === targetMonth);

        return {
          name, // Fallback safe key; let client wrappers format runtime localization cleanly
          appointment: monthData ? Number(monthData.total) : 0,
          completed: monthData ? Number(monthData.completed) : 0
        };
      });

      return { success: true, data: chartData, status: 200 };
    } catch (error) {
      console.error('[getAppointmentStats]', error);
      return { success: false, message: 'Internal Server Error', status: 500 };
    }
  });

// Optimized for real-time PowerSync local pipeline integration
export const getRealtimeAppointmentStats = createServerFn({ method: 'GET' })
  .validator(z.object({ userId: z.string(), year: z.number().optional() }))
  .handler(async ({ data: input }) => {
    return getAppointmentStats({ data: { userId: input.userId, year: input.year } });
  });
