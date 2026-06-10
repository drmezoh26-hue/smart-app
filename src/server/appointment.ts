'use server';

import { createServerFn } from '@tanstack/react-start';
import { endOfMonth, getMonth, startOfYear } from 'date-fns';
import { z } from 'zod';

import db from '@/lib/db';
import type { AppointmentStatus, Prisma } from '@/prisma/client';
import { Prisma as PrismaNamespace } from '@/prisma/client';

import { authMiddleware, getSession } from '../lib/auth/functions';
import { syncToPowerSync } from '../lib/powersync/sync';
import { AppointmentSchema, VitalSignsSchema } from '../lib/schema';

export const listQuerySchema = z
  .object({
    search: z.string().optional(),
    page: z.number().optional(),
    pageSize: z.number().optional()
  })
  .optional();
// Validation Schemas
const AppointmentIdSchema = z.object({
  id: z.uuid('Appointment ID must be a positive integer')
});

const AllAppointmentsQuerySchema = z.object({
  page: z.number().int().positive().default(1),
  limit: z.number().int().min(1).max(100).default(10),
  search: z.string().optional(),
  id: z.uuid().optional()
});

// Helper function for building Prisma query
const buildAppointmentQuery = (id?: string, search?: string): Prisma.AppointmentWhereInput => {
  const conditions: Prisma.AppointmentWhereInput[] = [];

  // Search conditions
  if (search) {
    conditions.push({
      OR: [
        { patient: { firstName: { contains: search, mode: 'insensitive' } } },
        { patient: { lastName: { contains: search, mode: 'insensitive' } } },
        { doctor: { name: { contains: search, mode: 'insensitive' } } }
      ]
    });
  }

  // ID filter conditions
  if (id) {
    conditions.push({
      OR: [{ patientId: id }, { doctorId: id }]
    });
  }

  return conditions.length > 0 ? { AND: conditions } : {};
};

// Get appointment by ID with validation
export const getAppointmentById = createServerFn({ method: 'GET' })
  .validator((data: unknown) => {
    const result = AppointmentIdSchema.safeParse(data);
    if (!result.success) {
      throw new Error(`Invalid appointment ID: ${result.error.message}`);
    }
    return result.data.id;
  })
  .handler(async ({ data: id }) => {
    try {
      const appointment = await db.appointment.findUnique({
        where: { id },
        include: {
          doctor: {
            select: {
              id: true,
              name: true,
              specialization: true,
              img: true
            }
          },
          patient: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              dateOfBirth: true,
              gender: true,
              img: true,
              address: true,
              phone: true
            }
          }
        }
      });

      if (!appointment) {
        return {
          success: false,
          message: 'Appointment not found',
          status: 404
        } as const;
      }

      return {
        success: true,
        data: appointment,
        status: 200
      } as const;
    } catch (error) {
      console.error('Error fetching appointment by ID:', error);
      return {
        success: false,
        message: 'Internal server error',
        status: 500
      } as const;
    }
  });

// Get paginated appointments with filters
export const getAppointments = createServerFn({ method: 'GET' })
  .validator((data: unknown) => {
    const result = AllAppointmentsQuerySchema.safeParse(data);
    if (!result.success) {
      throw new Error(`Invalid query parameters: ${result.error.message}`);
    }
    return result.data;
  })
  .handler(async ({ data: { page, limit, search, id } }) => {
    try {
      const skip = (page - 1) * limit;
      const where = buildAppointmentQuery(id, search);

      const [appointments, totalCount] = await Promise.all([
        db.appointment.findMany({
          where,
          skip,
          take: limit,
          select: {
            id: true,
            patientId: true,
            doctorId: true,
            type: true,
            appointmentDate: true,
            time: true,
            status: true,
            patient: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                phone: true,
                gender: true,
                img: true,
                dateOfBirth: true,
                colorCode: true
              }
            },
            doctor: {
              select: {
                id: true,
                name: true,
                specialization: true,
                colorCode: true,
                img: true
              }
            }
          },
          orderBy: { appointmentDate: 'desc' }
        }),
        db.appointment.count({ where })
      ]);

      const totalPages = Math.ceil(totalCount / limit);

      return {
        success: true,
        data: appointments,
        pagination: {
          currentPage: page,
          totalPages,
          totalRecords: totalCount,
          pageSize: limit,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1
        },
        status: 200
      } as const;
    } catch (error) {
      console.error('Error fetching appointments:', error);
      return {
        success: false,
        message: 'Internal server error',
        status: 500
      } as const;
    }
  });

// Get appointment with full medical records
export const getAppointmentWithMedicalRecords = createServerFn({ method: 'GET' })
  // 1. Change 'Appointment' type here to match what the schema actually checks
  .validator((data: { id: string }) => {
    const result = AppointmentIdSchema.safeParse(data);
    if (!result.success) {
      throw new Error(`Invalid appointment ID: ${result.error.message}`);
    }
    return result.data.id;
  })
  .handler(async ({ data: id }) => {
    try {
      const appointment = await db.appointment.findUnique({
        where: { id },
        include: {
          patient: true,
          doctor: true,
          payments: {
            orderBy: { createdAt: 'desc' }
          },
          medicalRecords: {
            include: {
              diagnosis: true,
              labTest: true,
              vitalSigns: true
            },
            orderBy: { createdAt: 'desc' }
          }
        }
      });

      if (!appointment) {
        return {
          success: false,
          message: 'Appointment not found',
          status: 404
        } as const;
      }

      return {
        success: true,
        data: appointment,
        status: 200
      } as const;
    } catch (error) {
      console.error('Error fetching appointment with medical records:', error);
      return {
        success: false,
        message: 'Internal server error',
        status: 500
      } as const;
    }
  });

// Create appointment mutation
export const createAppointment = createServerFn({ method: 'POST' })
  .validator((data: unknown) => {
    const schema = z.object({
      patientId: z.string().uuid(),
      doctorId: z.string().uuid(),
      appointmentDate: z.date(),
      time: z.string(),
      type: z.string().min(1),
      note: z.string().optional(),
      reason: z.string().optional()
    });

    const result = schema.safeParse(data);
    if (!result.success) {
      throw new Error(`Invalid appointment data: ${result.error.message}`);
    }
    return result.data;
  })
  .handler(async ({ data }) => {
    try {
      const appointment = await db.appointment.create({
        data: {
          ...data,
          status: 'SCHEDULED'
        },
        include: {
          patient: {
            select: { firstName: true, lastName: true }
          },
          doctor: {
            select: { name: true }
          }
        }
      });

      return {
        success: true,
        data: appointment,
        message: 'Appointment created successfully',
        status: 201
      } as const;
    } catch (error) {
      console.error('Error creating appointment:', error);
      return {
        success: false,
        message: 'Failed to create appointment',
        status: 500
      } as const;
    }
  });

// Update appointment mutation
export const updateAppointment = createServerFn({ method: 'POST' })
  .validator((data: unknown) => {
    const schema = z.object({
      id: z.uuid(),
      status: z.enum(['PENDING', 'SCHEDULED', 'CANCELLED', 'COMPLETED']).optional(),
      type: z.string().optional(),
      note: z.string().optional(),
      reason: z.string().optional(),
      appointmentDate: z.date().optional(),
      time: z.string().optional()
    });

    const result = schema.safeParse(data);
    if (!result.success) {
      throw new Error(`Invalid update data: ${result.error.message}`);
    }
    return result.data;
  })
  .handler(async ({ data: { id, ...updateData } }) => {
    try {
      const appointment = await db.appointment.update({
        where: { id },
        data: updateData,
        include: {
          patient: {
            select: { firstName: true, lastName: true }
          },
          doctor: {
            select: { name: true }
          }
        }
      });

      return {
        success: true,
        data: appointment,
        message: 'Appointment updated successfully',
        status: 200
      } as const;
    } catch (error) {
      console.error('Error updating appointment:', error);
      return {
        success: false,
        message: 'Failed to update appointment',
        status: 500
      } as const;
    }
  });

// Validation Schemas
const CreateAppointmentSchema = AppointmentSchema;
const UpdateAppointmentStatusSchema = z.object({
  id: z.uuid(),
  status: z.enum(['PENDING', 'SCHEDULED', 'COMPLETED', 'CANCELLED']),
  reason: z.string().optional()
});
const AddVitalSignsSchema = VitalSignsSchema.extend({
  appointmentId: z.uuid(),
  doctorId: z.string()
});

// Create New Appointment
export const createNewAppointment = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(CreateAppointmentSchema)
  .handler(async ({ context, data: input }) => {
    try {
      // Check if user has permission
      const allowedRoles = ['ADMIN', 'DOCTOR', 'NURSE', 'PATIENT'];
      if (!allowedRoles.includes(context.session?.user.role ?? '')) {
        return {
          success: false,
          error: 'Unauthorized to create appointments'
        };
      }

      const appointment = await db.appointment.create({
        data: {
          patientId: input.patientId,
          doctorId: input.doctorId,
          time: input.time,
          type: input.type,
          appointmentDate: new Date(input.appointmentDate),
          note: input.note,
          status: 'SCHEDULED',
          createdBy: context.session?.user.id
        },
        include: {
          patient: {
            select: {
              firstName: true,
              lastName: true,
              email: true,
              phone: true
            }
          },
          doctor: {
            select: {
              name: true,
              specialization: true
            }
          }
        }
      });

      // Sync to PowerSync
      await syncToPowerSync('appointments', appointment);

      // Audit log
      await db.auditLog.create({
        data: {
          userId: context.session?.user.id ?? '',
          modelType: 'Appointment',
          modelId: appointment.id.toString(),
          action: 'CREATE',
          details: `Created appointment for patient ${appointment.patientId} with doctor ${appointment.doctorId}`
        }
      });

      return {
        success: true,
        data: appointment,
        message: 'Appointment booked successfully'
      };
    } catch (error) {
      console.error('[createNewAppointment]', error);
      return {
        success: false,
        error: 'Failed to create appointment'
      };
    }
  });

// Update Appointment Status
export const updateAppointmentStatus = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(UpdateAppointmentStatusSchema)
  .handler(async ({ context, data: input }) => {
    try {
      const { id, status, reason } = input;

      // Check permissions
      const appointment = await db.appointment.findUnique({
        where: { id },
        select: { doctorId: true, patientId: true }
      });

      const isDoctor = context.session?.user.id ?? '' === appointment?.doctorId;
      const isAdmin = context.session?.user.role === 'ADMIN';
      const isPatient = context.session?.user.id ?? '' === appointment?.patientId;

      if (!isDoctor && !isAdmin && !isPatient) {
        return {
          success: false,
          error: 'Unauthorized to update this appointment'
        };
      }

      const updated = await db.appointment.update({
        where: { id },
        data: {
          status,
          reason: reason || undefined,
          updatedBy: context.session?.user.id ?? '',
          updatedAt: new Date()
        }
      });

      // Sync to PowerSync
      await syncToPowerSync('appointments', updated);

      // Audit log
      await db.auditLog.create({
        data: {
          userId: context.session?.user.id ?? '',
          modelType: 'Appointment',
          modelId: id.toString(),
          action: 'UPDATE',
          details: `Updated appointment status to ${status}`
        }
      });

      return {
        success: true,
        data: updated,
        message: `Appointment ${status.toLowerCase()} successfully`
      };
    } catch (error) {
      console.error('[updateAppointmentStatus]', error);
      return {
        success: false,
        error: 'Failed to update appointment'
      };
    }
  });

// Add Vital Signs
export const addVitalSigns = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(AddVitalSignsSchema)
  .handler(async ({ context, data: input }) => {
    try {
      const { appointmentId, doctorId, ...vitalSignsData } = input;

      // Check if user is doctor or nurse
      const allowedRoles = ['ADMIN', 'DOCTOR', 'NURSE'];
      if (!allowedRoles.includes(context.session?.user.role ?? 'DOCTOR')) {
        return {
          success: false,
          error: 'Unauthorized to add vital signs'
        };
      }

      // Find or create medical record
      let medicalRecord = await db.medicalRecords.findFirst({
        where: {
          appointmentId: appointmentId,
          doctorId: doctorId
        }
      });

      if (!medicalRecord) {
        medicalRecord = await db.medicalRecords.create({
          data: {
            patientId: vitalSignsData.patientId,
            appointmentId: appointmentId,
            doctorId: doctorId,
            createdBy: context.session?.user.id ?? ''
          }
        });
      }

      // Add vital signs
      const vitalSigns = await db.vitalSigns.create({
        data: {
          ...vitalSignsData,
          medicalId: medicalRecord.id,
          createdBy: context.session?.user.id ?? ''
        }
      });

      // Sync to PowerSync
      await syncToPowerSync('vitalSigns', vitalSigns);

      return {
        success: true,
        data: vitalSigns,
        message: 'Vital signs added successfully'
      };
    } catch (error) {
      console.error('[addVitalSigns]', error);
      return {
        success: false,
        error: 'Failed to add vital signs'
      };
    }
  });

// Get Today's Appointments for Doctor
export const getTodayAppointments = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const appointments = await db.appointment.findMany({
        where: {
          doctorId: context.session?.user.id ?? '',
          appointmentDate: {
            gte: today,
            lt: tomorrow
          }
        },
        include: {
          patient: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              phone: true,
              email: true
            }
          }
        },
        orderBy: { time: 'asc' }
      });

      return {
        success: true,
        data: appointments
      };
    } catch (error) {
      console.error('[getTodayAppointments]', error);
      return {
        success: false,
        error: 'Failed to fetch appointments'
      };
    }
  });

/**
 * Get available time slots for a doctor on a specific date
 */
export const getAvailableTimeSlots = createServerFn({ method: 'GET' })
  .validator(z.object({ doctorId: z.string(), date: z.date() }))
  .handler(async ({ data: { doctorId, date } }) => {
    try {
      const dayName = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(date);

      const workingDay = await db.workingDays.findFirst({
        where: {
          doctorId,
          day: { equals: dayName, mode: 'insensitive' }
        }
      });

      if (!workingDay) return { success: true, data: [] };

      const existingAppointments = await db.appointment.findMany({
        where: {
          doctorId,
          appointmentDate: date,
          status: { not: 'CANCELLED' }
        },
        select: { time: true }
      });

      const bookedSlots = existingAppointments.map(a => a.time);

      // Simple logic to generate 30-min slots between start and end time
      const slots: string[] = [];
      const current = new Date(`2000-01-01T${workingDay.startTime}:00`);
      const end = new Date(`2000-01-01T${workingDay.closeTime}:00`);

      while (current < end) {
        const timeString = current.toTimeString().substring(0, 5);
        if (!bookedSlots.includes(timeString)) {
          slots.push(timeString);
        }
        current.setMinutes(current.getMinutes() + 30);
      }

      return { success: true, data: slots };
    } catch (error) {
      console.error('[getAvailableTimeSlots]', error);
      return { success: false, error: 'Failed to fetch slots' };
    }
  });

/**
 * Lightweight list of services for dropdowns
 */
export const listServices = createServerFn({ method: 'GET' })
  .validator(listQuerySchema)
  .handler(async ({ data }) => {
    try {
      const services = await db.services.findMany({
        where: data?.search ? { serviceName: { contains: data.search, mode: 'insensitive' } } : {},
        select: { id: true, serviceName: true, price: true },
        orderBy: { serviceName: 'asc' }
      });
      return { success: true, data: services };
    } catch (error) {
      console.error('[listServices]', error);
      return { success: false, error: 'Failed to fetch services' };
    }
  });

/**
 * Lightweight list of doctors for dropdowns
 */
export const listDoctors = createServerFn({ method: 'GET' })
  .validator(listQuerySchema)
  .handler(async ({ data }) => {
    try {
      const doctors = await db.doctor.findMany({
        where: {
          isDeleted: false,
          ...(data?.search && {
            name: { contains: data.search, mode: 'insensitive' }
          })
        },
        select: { id: true, name: true, specialization: true },
        orderBy: { name: 'asc' }
      });
      return { success: true, data: doctors };
    } catch (error) {
      console.error('[listDoctors]', error);
      return { success: false, error: 'Failed to fetch doctors' };
    }
  });

/**
 * Lightweight list of patients for dropdowns
 */
export const listPatients = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .validator(listQuerySchema)
  .handler(async ({ context, data }) => {
    try {
      if (context.session?.user.role === 'PATIENT') {
        return { success: false, error: 'Unauthorized' };
      }

      const where: Prisma.PatientWhereInput = { isDeleted: false };

      if (data?.search) {
        where.OR = [
          { firstName: { contains: data.search, mode: 'insensitive' } },
          { lastName: { contains: data.search, mode: 'insensitive' } },
          { phone: { contains: data.search, mode: 'insensitive' } }
        ];
      }

      const patients = await db.patient.findMany({
        where,
        select: {
          id: true,
          firstName: true,
          email: true,
          phone: true,
          lastName: true
        },
        orderBy: { firstName: 'asc' }
      });
      return { success: true, data: patients };
    } catch (error) {
      console.error('[listPatients]', error);
      return { success: false, error: 'Failed to fetch patients' };
    }
  });

export const listAppointments = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .validator(
    z.object({
      patientId: z.string().optional(),
      doctorId: z.string().optional(),
      page: z.number().optional().default(1),
      status: z.enum(['PENDING', 'SCHEDULED', 'COMPLETED', 'CANCELLED']).optional(),
      limit: z.number().optional().default(10)
    })
  )
  .handler(async ({ context, data: input }) => {
    try {
      const userRole = context.session?.user.role;
      const userId = context.session?.user.id;

      const where: Prisma.AppointmentWhereInput = {};

      // Role-based filtering
      if (userRole === 'PATIENT') {
        where.patientId = userId;
      } else if (userRole === 'DOCTOR') {
        where.doctorId = userId;
      } else {
        // Admin/Nurse can filter by specific IDs
        if (input.patientId) where.patientId = input.patientId;
        if (input.doctorId) where.doctorId = input.doctorId;
      }

      if (input.status) {
        where.status = input.status;
      }

      const appointments = await db.appointment.findMany({
        where,
        take: input.limit,
        orderBy: { appointmentDate: 'desc' },
        include: {
          doctor: {
            select: { name: true, specialization: true, img: true, colorCode: true }
          },
          patient: {
            select: { firstName: true, lastName: true, img: true, colorCode: true }
          }
        }
      });

      return {
        success: true,
        data: appointments
      };
    } catch (error) {
      console.error('[listAppointments]', error);
      return {
        success: false,
        error: 'Failed to list appointments'
      };
    }
  });

const initializeMonthlyData = () => {
  const this_year = new Date().getFullYear();
  const currentMonth = getMonth(new Date());

  const months = Array.from({ length: currentMonth + 1 }, (_, index) => ({
    name: new Intl.DateTimeFormat('en-US', { month: 'short' }).format(new Date(this_year, index)),
    appointment: 0,
    completed: 0
  }));

  return months;
};

interface Appointment {
  status: AppointmentStatus;
  appointmentDate: Date;
}

export const processAppointments = async (appointments: Appointment[]) => {
  const monthlyData = initializeMonthlyData();

  const appointmentCounts = appointments.reduce<Record<AppointmentStatus, number>>(
    (acc, appointment) => {
      const { status, appointmentDate } = appointment;

      // Only process valid dates
      if (appointmentDate && !Number.isNaN(appointmentDate.getTime())) {
        const monthIndex = getMonth(appointmentDate);

        if (appointmentDate >= startOfYear(new Date()) && appointmentDate <= endOfMonth(new Date())) {
          if (monthlyData[monthIndex]) {
            monthlyData[monthIndex].appointment += 1;

            if (status === 'COMPLETED') {
              monthlyData[monthIndex].completed += 1;
            }
          }
        }
      }

      // Grouping by status
      if (status in acc) {
        acc[status] = (acc[status] || 0) + 1;
      }

      return acc;
    },
    {
      PENDING: 0,
      SCHEDULED: 0,
      COMPLETED: 0,
      CANCELLED: 0
    }
  );

  return { appointmentCounts, monthlyData };
};

const getAppointmentStatsSchema = z.object({
  userId: z.string().optional(),
  year: z.number().optional()
});

export const getAppointmentStats = createServerFn({ method: 'GET' })
  .validator(getAppointmentStatsSchema)
  .handler(async ({ data: input }) => {
    const session = await getSession();

    if (!session) {
      throw new Error('Unauthorized');
    }

    const year = input.year || new Date().getFullYear();
    const userId = input.userId || session.user.id;
    const userRole = session.user.role;

    // Build where clause based on user role
    const whereClause: Prisma.AppointmentWhereInput = {
      appointmentDate: {
        gte: new Date(year, 0, 1),
        lt: new Date(year + 1, 0, 1)
      }
    };

    if (userRole === 'doctor') {
      whereClause.doctorId = userId;
    } else if (userRole === 'patient') {
      whereClause.patientId = userId;
    }

    // Fetch appointment counts grouped by month
    const appointments = await db.$queryRaw`
      SELECT
        EXTRACT(MONTH FROM appointment_date) as month,
        COUNT(*) as total,
        SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END) as completed
      FROM appointments
      WHERE
        appointment_date >= ${new Date(year, 0, 1)}
        AND appointment_date < ${new Date(year + 1, 0, 1)}
        ${userRole === 'doctor' ? PrismaNamespace.sql`AND doctor_id = ${userId}` : PrismaNamespace.sql``}
        ${userRole === 'patient' ? PrismaNamespace.sql`AND patient_id = ${userId}` : PrismaNamespace.sql``}
      GROUP BY EXTRACT(MONTH FROM appointment_date)
      ORDER BY month ASC
    `;

    // Format data for chart
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const chartData = months.map((month, index) => {
      const monthData = (appointments as { month: number; total: bigint; completed: bigint }[]).find(
        a => Number(a.month) === index + 1
      );
      return {
        name: month,
        appointment: Number(monthData?.total || 0),
        completed: Number(monthData?.completed || 0)
      };
    });

    return chartData;
  });

// Server function for PowerSync initial sync
export const getInitialAppointmentData = createServerFn({ method: 'GET' })
  .validator(z.object({ userId: z.string() }))
  .handler(async ({ data: input }) => {
    const session = await getSession();

    if (!session || session.user.id !== input.userId) {
      throw new Error('Unauthorized');
    }

    // Fetch all relevant data for PowerSync
    const appointments = await db.appointment.findMany({
      where: {
        OR: [{ doctorId: input.userId }, { patientId: input.userId }]
      },
      include: {
        patient: {
          select: { id: true, firstName: true, lastName: true }
        },
        doctor: {
          select: { id: true, name: true, specialization: true }
        }
      },
      orderBy: {
        appointmentDate: 'desc'
      }
    });

    return appointments;
  });
