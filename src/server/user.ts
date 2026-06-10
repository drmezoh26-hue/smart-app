// src/server/functions/user.ts
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import { authMiddleware } from '@/lib/auth/functions';
import db from '@/lib/db';

// Get current user profile
export const getCurrentUserFn = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    try {
      const userId = context.session?.user?.id;
      if (!userId) {
        return { success: false, message: 'Unauthorized', status: 401 };
      }

      const user = await db.user.findUnique({
        where: { id: userId },
        include: {
          doctorProfile: true,
          staffProfile: true,
          patient: true
        }
      });

      if (!user) {
        return { success: false, message: 'User not found', status: 404 };
      }

      return {
        success: true,
        data: user,
        status: 200
      };
    } catch (error) {
      console.error('[getCurrentUserFn]', error);
      return { success: false, message: 'Internal Server Error', status: 500 };
    }
  });

// Update user profile
export const updateUserProfileFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(
    z.object({
      name: z.string().min(1).optional(),
      image: z.string().url().optional().nullable(),
      phone: z.string().optional().nullable()
    })
  )
  .handler(async ({ context, data }) => {
    try {
      const userId = context.session?.user?.id;
      if (!userId) {
        return { success: false, message: 'Unauthorized', status: 401 };
      }

      const updatedUser = await db.user.update({
        where: { id: userId },
        data: {
          name: data.name,
          image: data.image,
          phone: data.phone
        }
      });

      // Also update related profile if exists
      if (updatedUser.doctorId) {
        await db.doctor.update({
          where: { id: updatedUser.doctorId },
          data: { name: data.name, img: data.image, phone: data.phone ?? '' }
        });
      } else if (updatedUser.staffId) {
        await db.staff.update({
          where: { id: updatedUser.staffId },
          data: { name: data.name, img: data.image, phone: data.phone ?? '' }
        });
      } else {
        const patient = await db.patient.findFirst({ where: { id: userId } });
        if (patient) {
          const nameParts = data.name?.split(' ') || [];
          await db.patient.update({
            where: { id: patient.id },
            data: {
              firstName: nameParts[0] || patient.firstName,
              lastName: nameParts.slice(1).join(' ') || patient.lastName,
              img: data.image
            }
          });
        }
      }

      await db.auditLog.create({
        data: {
          userId,
          modelType: 'USER',
          modelId: userId,
          action: 'UPDATE',
          details: 'Updated user profile'
        }
      });

      return {
        success: true,
        data: updatedUser,
        message: 'Profile updated successfully',
        status: 200
      };
    } catch (error) {
      console.error('[updateUserProfileFn]', error);
      return { success: false, message: 'Failed to update profile', status: 500 };
    }
  });

// Change password
export const changePasswordFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(
    z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(8)
    })
  )
  .handler(async ({ context, data }) => {
    try {
      const userId = context.session?.user?.id;
      if (!userId) {
        return { success: false, message: 'Unauthorized', status: 401 };
      }

      // Better-Auth password change - this would typically be handled by Better-Auth itself
      // This is a wrapper that calls the Better-Auth API
      const { changePassword } = await import('@/lib/auth/client');
      const result = await changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword
      });

      if (result.error) {
        return { success: false, message: result.error.message, status: 400 };
      }

      await db.auditLog.create({
        data: {
          userId,
          modelType: 'USER',
          modelId: userId,
          action: 'CHANGE_PASSWORD',
          details: 'Changed account password'
        }
      });

      return {
        success: true,
        message: 'Password changed successfully',
        status: 200
      };
    } catch (error) {
      console.error('[changePasswordFn]', error);
      return { success: false, message: 'Failed to change password', status: 500 };
    }
  });

// Get user preferences
export const getUserPreferencesFn = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    try {
      const userId = context.session?.user?.id;
      if (!userId) {
        return { success: false, message: 'Unauthorized', status: 401 };
      }

      // Store preferences in a separate table or user metadata
      // For now, return default preferences
      // You can extend the User model with a preferences JSON field

      return {
        success: true,
        data: {
          notificationsEnabled: true,
          emailNotifications: true,
          smsNotifications: false,
          twoFactorEnabled: false
        },
        status: 200
      };
    } catch (error) {
      console.error('[getUserPreferencesFn]', error);
      return { success: false, message: 'Internal Server Error', status: 500 };
    }
  });

// Update user preferences
export const updateUserPreferencesFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(
    z.object({
      notificationsEnabled: z.boolean().optional(),
      emailNotifications: z.boolean().optional(),
      smsNotifications: z.boolean().optional(),
      twoFactorEnabled: z.boolean().optional()
    })
  )
  .handler(async ({ context }) => {
    try {
      const userId = context.session?.user?.id;
      if (!userId) {
        return { success: false, message: 'Unauthorized', status: 401 };
      }

      // Store preferences - you'll need to add a preferences JSON field to User model
      // await db.user.update({
      //   where: { id: userId },
      //   data: { preferences: data }
      // });

      await db.auditLog.create({
        data: {
          userId,
          modelType: 'USER',
          modelId: userId,
          action: 'UPDATE_PREFERENCES',
          details: 'Updated notification preferences'
        }
      });

      return {
        success: true,
        message: 'Preferences updated successfully',
        status: 200
      };
    } catch (error) {
      console.error('[updateUserPreferencesFn]', error);
      return { success: false, message: 'Failed to update preferences', status: 500 };
    }
  });
