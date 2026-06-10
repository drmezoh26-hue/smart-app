'use server';
import { createServerFn } from '@tanstack/react-start';
import z from 'zod';

import db from '@/lib/db';

import { authMiddleware } from '../lib/auth/functions';
import { DoctorSchema, ServicesSchema, StaffSchema, WorkingDaysSchema } from '../lib/schema';
import { daysOfWeek, generateRandomColor } from '../utils';
import { processAppointments } from './appointment';

export const getAdminDashboardStatsFn = createServerFn({ method: 'GET' }).handler(async () => {
  try {
    const todayDate = new Date().getDay();
    const today = daysOfWeek[todayDate];

    const [totalPatient, totalDoctors, appointments, doctors] = await Promise.all([
      db.patient.count(),
      db.doctor.count(),
      db.appointment.findMany({
        include: {
          patient: {
            select: {
              id: true,
              lastName: true,
              firstName: true,
              img: true,
              colorCode: true,
              gender: true,
              dateOfBirth: true
            }
          },
          doctor: {
            select: {
              name: true,
              img: true,
              colorCode: true,
              specialization: true
            }
          }
        },
        orderBy: { appointmentDate: 'desc' }
      }),
      db.doctor.findMany({
        where: {
          workingDays: {
            some: { day: { equals: today, mode: 'insensitive' } }
          }
        },
        select: {
          id: true,
          name: true,
          specialization: true,
          img: true,
          colorCode: true
        },
        take: 5
      })
    ]);

    const { appointmentCounts, monthlyData } = await processAppointments(appointments);

    const last5Records = appointments.slice(0, 5);

    return {
      success: true,
      totalPatient,
      totalDoctors,
      appointmentCounts,
      availableDoctors: doctors,
      monthlyData,
      last5Records,
      totalAppointments: appointments.length,
      status: 200
    };
  } catch (_error) {
    return { error: true, message: 'Something went wrong' };
  }
});

export const getServicesFn = createServerFn({ method: 'GET' }).handler(async () => {
  try {
    const data = await db.services.findMany({
      orderBy: { serviceName: 'asc' }
    });

    if (!data) {
      return {
        success: false,
        message: 'Data not found',
        status: 404,
        data: []
      };
    }

    return {
      success: true,
      data
    };
  } catch (_error) {
    return { success: false, message: 'Internal Server Error', status: 500 };
  }
});

// Validation Schemas
const CreateStaffSchema = StaffSchema.extend({
  password: z.string().min(8)
});

const CreateDoctorSchema = DoctorSchema.extend({
  password: z.string().min(8),
  work_schedule: WorkingDaysSchema
});

const CreateServiceSchema = ServicesSchema;

// Create New Staff Member
export const createNewStaff = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(CreateStaffSchema)
  .handler(async ({ context, data: input }) => {
    try {
      // Check if user is admin
      if (context.session?.user.role !== 'ADMIN') {
        return {
          success: false,
          error: 'Unauthorized - Admin access required'
        };
      }

      // Create staff member
      const staff = await db.staff.create({
        data: {
          id: `staff_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          name: input.name,
          phone: input.phone,
          email: input.email,
          address: input.address,
          role: input.role,
          licenseNumber: input.licenseNumber,
          department: input.department,
          colorCode: generateRandomColor(),
          status: 'ACTIVE',
          createdBy: context.session?.user.id
        }
      });

      // Audit log
      await db.auditLog.create({
        data: {
          userId: context.session?.user.id ?? '',
          modelType: 'Staff',
          modelId: staff.id,
          action: 'CREATE',
          details: `Created staff member: ${input.name}`
        }
      });

      return {
        success: true,
        data: staff,
        message: 'Staff member added successfully'
      };
    } catch (error) {
      console.error('[createNewStaff]', error);
      return {
        success: false,
        error: 'Failed to create staff member'
      };
    }
  });

// Create New Doctor
export const createNewDoctor = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(CreateDoctorSchema)
  .handler(async ({ context, data: input }) => {
    try {
      // Check if user is admin
      if (context.session?.user.role !== 'ADMIN') {
        return {
          success: false,
          error: 'Unauthorized - Admin access required'
        };
      }

      const { name, work_schedule, licenseNumber, ...doctorData } = input;

      // Create doctor
      const doctor = await db.doctor.create({
        data: {
          ...doctorData,
          licenseNumber: licenseNumber,
          id: `doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          name,
          colorCode: generateRandomColor(),
          createdBy: context.session?.user.id ?? ''
        }
      });

      // Create working days
      if (work_schedule && work_schedule.length > 0) {
        await Promise.all(
          work_schedule.map(day =>
            db.workingDays.create({
              data: {
                ...day,
                doctorId: doctor.id,
                createdBy: context.session?.user.id
              }
            })
          )
        );
      }

      // Audit log
      await db.auditLog.create({
        data: {
          userId: context.session?.user.id ?? '',
          modelType: 'Doctor',
          modelId: doctor.id,
          action: 'CREATE',
          details: `Created doctor: ${name}`
        }
      });

      return {
        success: true,
        data: doctor,
        message: 'Doctor added successfully'
      };
    } catch (error) {
      console.error('[createNewDoctor]', error);
      return {
        success: false,
        error: 'Failed to create doctor'
      };
    }
  });

// Add New Service
export const addNewService = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(CreateServiceSchema)
  .handler(async ({ context, data: input }) => {
    try {
      // Check if user is admin or staff
      if (!['ADMIN', 'CASHIER'].includes(context.session?.user.role ?? 'DOCTOR')) {
        return {
          success: false,
          error: 'Unauthorized - Admin or Cashier access required'
        };
      }

      const service = await db.services.create({
        data: {
          ...input,
          price: Number(input.price),
          createdBy: context.session?.user.id
        }
      });

      // Audit log
      await db.auditLog.create({
        data: {
          userId: context.session?.user.id ?? '',
          modelType: 'Service',
          modelId: service.id.toString(),
          action: 'CREATE',
          details: `Created service: ${input.serviceName}`
        }
      });

      return {
        success: true,
        data: service,
        message: 'Service added successfully'
      };
    } catch (error) {
      console.error('[addNewService]', error);
      return {
        success: false,
        error: 'Failed to add service'
      };
    }
  });

// Update Staff Member
export const updateStaff = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(
    z.object({
      id: z.string(),
      data: StaffSchema.partial()
    })
  )
  .handler(async ({ context, data: input }) => {
    try {
      if (context.session?.user.role !== 'ADMIN') {
        return {
          success: false,
          error: 'Unauthorized - Admin access required'
        };
      }

      const staff = await db.staff.update({
        where: { id: input.id },
        data: {
          ...input.data,
          updatedBy: context.session?.user.id,
          updatedAt: new Date()
        }
      });

      await db.auditLog.create({
        data: {
          userId: context.session?.user.id ?? '',
          modelType: 'Staff',
          modelId: staff.id,
          action: 'UPDATE',
          details: `Updated staff member: ${staff.name}`
        }
      });

      return {
        success: true,
        data: staff,
        message: 'Staff member updated successfully'
      };
    } catch (error) {
      console.error('[updateStaff]', error);
      return {
        success: false,
        error: 'Failed to update staff member'
      };
    }
  });

export const getRatingStats = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    try {
      if (context.session?.user.role !== 'ADMIN') {
        return {
          success: false,
          error: 'Unauthorized - Admin access required'
        };
      }

      const ratings = await db.rating.findMany({
        select: {
          rating: true
        }
      });

      const totalRatings = ratings.length;
      const sumRatings = ratings.reduce((sum, r) => sum + r.rating, 0);
      const averageRating = totalRatings > 0 ? sumRatings / totalRatings : 0;

      // Group by star count
      const distribution = ratings.reduce(
        (acc, r) => {
          acc[r.rating] = (acc[r.rating] || 0) + 1;
          return acc;
        },
        {} as Record<number, number>
      );

      return {
        success: true,
        data: {
          totalRatings,
          averageRating: Number(averageRating.toFixed(1)),
          distribution
        }
      };
    } catch (error) {
      console.error('[getRatingStats]', error);
      return { success: false, error: 'Failed to fetch rating statistics' };
    }
  });

export const getRatingById = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ context, data: input }) => {
    try {
      if (context.session?.user.role !== 'ADMIN') {
        return {
          success: false,
          error: 'Unauthorized - Admin access required'
        };
      }

      const rating = await db.rating.findUnique({
        where: { id: input.id },
        include: {
          patient: { select: { firstName: true, lastName: true, img: true } },
          doctor: { select: { name: true, specialization: true } }
        }
      });

      if (!rating) {
        return { success: false, error: 'Rating not found' };
      }

      return { success: true, data: rating };
    } catch (error) {
      console.error('[getRatingById]', error);
      return { success: false, error: 'Failed to fetch rating' };
    }
  });

export const updateService = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(
    z.object({
      id: z.string(),
      data: ServicesSchema.partial()
    })
  )
  .handler(async ({ context, data: input }) => {
    try {
      if (!['ADMIN', 'CASHIER'].includes(context.session?.user.role ?? '')) {
        return { success: false, error: 'Unauthorized' };
      }

      const service = await db.services.update({
        where: { id: input.id },
        data: {
          ...input.data,
          updatedAt: new Date()
        }
      });

      return {
        success: true,
        data: service,
        message: 'Service updated successfully'
      };
    } catch (error) {
      console.error('[updateService]', error);
      return { success: false, error: 'Failed to update service' };
    }
  });

export const deleteService = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ context, data: input }) => {
    try {
      if (context.session?.user.role !== 'ADMIN') {
        return { success: false, error: 'Unauthorized' };
      }

      await db.services.delete({
        where: { id: input.id }
      });

      await db.auditLog.create({
        data: {
          userId: context.session?.user.id ?? '',
          modelType: 'Service',
          modelId: input.id,
          action: 'DELETE',
          details: `Deleted service ID: ${input.id}`
        }
      });

      return { success: true, message: 'Service deleted successfully' };
    } catch (error) {
      console.error('[deleteService]', error);
      return { success: false, error: 'Failed to delete service' };
    }
  });
