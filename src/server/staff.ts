import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import db from '@/lib/db';

export const getAllStaff = createServerFn({ method: 'GET' })
  .validator(
    z.object({
      page: z.union([z.number(), z.string()]).default(1),
      limit: z.union([z.number(), z.string()]).optional(),
      search: z.string().optional()
    })
  )
  .handler(async ({ data: { page, limit, search } }) => {
    try {
      const PAGENumber = Number(page) <= 0 ? 1 : Number(page);
      const LIMIT = Number(limit) || 10;

      const SKIP = (PAGENumber - 1) * LIMIT;

      const [staff, totalRecords] = await Promise.all([
        db.staff.findMany({
          where: {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { phone: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } }
            ]
          },

          skip: SKIP,
          take: LIMIT
        }),
        db.staff.count()
      ]);

      const totalPages = Math.ceil(totalRecords / LIMIT);

      return {
        success: true,
        data: staff,
        totalRecords,
        totalPages,
        currentPage: PAGENumber,
        status: 200
      };
    } catch (_error) {
      return { success: false, message: 'Internal Server Error', status: 500 };
    }
  });
