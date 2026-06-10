import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import db from '@/lib/db';
import { reviewSchema } from '@/lib/schema';

import { authMiddleware } from '../lib/auth/functions';
import { syncToPowerSync } from '../lib/powersync/sync';

// Delete Data by ID
export const deleteDataById = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(
    z.object({
      id: z.string(),
      deleteType: z.enum(['doctor', 'staff', 'patient', 'payment', 'bill'])
    })
  )
  .handler(async ({ context, data: input }) => {
    try {
      // Check if user is admin
      if (context.session?.user.role !== 'ADMIN') {
        return {
          success: false,
          error: 'Unauthorized - Admin access required'
        };
      }

      const { id, deleteType } = input;

      // Perform deletion based on type
      switch (deleteType) {
        case 'doctor':
          await db.doctor.update({
            where: { id },
            data: { isDeleted: true, updatedBy: context.session?.user.id ?? '' }
          });
          break;
        case 'staff':
          await db.staff.update({
            where: { id },
            data: { isDeleted: true, updatedBy: context.session?.user.id ?? '' }
          });
          break;
        case 'patient':
          await db.patient.update({
            where: { id },
            data: { isDeleted: true, updatedBy: context.session?.user.id ?? '' }
          });
          break;
        case 'payment':
          await db.payment.delete({ where: { id: id } });
          break;
        case 'bill':
          await db.patientBills.delete({ where: { id: id } });
          break;
      }

      // Audit log
      await db.auditLog.create({
        data: {
          userId: context.session?.user.id ?? '',
          modelType: deleteType.toUpperCase(),
          modelId: id,
          action: 'DELETE',
          details: `Deleted ${deleteType} with ID: ${id}`
        }
      });

      return {
        success: true,
        message: `${deleteType} deleted successfully`
      };
    } catch (error) {
      console.error('[deleteDataById]', error);
      return {
        success: false,
        error: 'Failed to delete data'
      };
    }
  });

// Create Review/Rating
export const createReview = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(reviewSchema)
  .handler(async ({ context, data: input }) => {
    try {
      const review = await db.rating.create({
        data: {
          ...input,
          staffId: input.staffId,
          patientId: input.patientId,
          rating: input.rating,
          comment: input.comment,
          createdBy: context.session?.user.id ?? ''
        }
      });

      // Sync to PowerSync
      await syncToPowerSync('ratings', review);

      return {
        success: true,
        data: review,
        message: 'Review created successfully'
      };
    } catch (error) {
      console.error('[createReview]', error);
      return {
        success: false,
        error: 'Failed to create review'
      };
    }
  });
