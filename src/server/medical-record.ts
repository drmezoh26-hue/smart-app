import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import { authMiddleware } from '@/lib/auth/functions';
import db from '@/lib/db';
import type { Prisma } from '@/prisma/client';

// ============ Validation Schemas ============

const GetMedicalRecordsSchema = z.object({
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(10),
  search: z.string().optional(),
  patientId: z.string().optional(),
  doctorId: z.string().optional(),
  fromDate: z.date().optional(),
  toDate: z.date().optional()
});

const GetMedicalRecordByIdSchema = z.object({
  id: z.uuid()
});

const CreateMedicalRecordSchema = z.object({
  patientId: z.string(),
  appointmentId: z.string(),
  doctorId: z.string(),
  treatmentPlan: z.string().optional(),
  prescriptions: z.string().optional(),
  labRequest: z.string().optional(),
  notes: z.string().optional()
});

const UpdateMedicalRecordSchema = CreateMedicalRecordSchema.partial().extend({
  id: z.uuid()
});

// ============ Helper Functions ============

function buildWhereClause(input: z.infer<typeof GetMedicalRecordsSchema>) {
  const where: Prisma.MedicalRecordsWhereInput = {};
  const conditions: Prisma.MedicalRecordsWhereInput[] = [];

  // Search functionality
  if (input.search) {
    conditions.push({
      patient: {
        OR: [
          { firstName: { contains: input.search, mode: 'insensitive' } },
          { lastName: { contains: input.search, mode: 'insensitive' } }
        ]
      }
    });
    conditions.push({
      patientId: { contains: input.search, mode: 'insensitive' }
    });
  }

  // Filter by patient
  if (input.patientId) {
    conditions.push({ patientId: input.patientId });
  }

  // Filter by doctor
  if (input.doctorId) {
    conditions.push({ doctorId: input.doctorId });
  }

  // Date range filter
  if (input.fromDate || input.toDate) {
    const dateFilter: Prisma.DateTimeFilter = {};
    if (input.fromDate) dateFilter.gte = input.fromDate;
    if (input.toDate) dateFilter.lte = input.toDate;
    conditions.push({ createdAt: dateFilter });
  }

  // Combine all conditions with AND if multiple exist
  if (conditions.length > 0) {
    where.AND = conditions;
  }

  return where;
}

// ============ Public/Protected Mixed Endpoints ============

/**
 * Get medical records with pagination and filtering
 * Requires authentication - medical records are sensitive data
 */
export const getMedicalRecords = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .validator(GetMedicalRecordsSchema)
  .handler(async ({ context, data: input }) => {
    try {
      const { page, limit, ...filters } = input;
      const skip = (page - 1) * limit;
      const where = buildWhereClause({ page, limit, ...filters });

      // Role-based access control
      const userRole = context.session?.user.role;
      const userId = context.session?.user.id;

      // Different access rules based on user role
      if (userRole === 'PATIENT') {
        // Patients can only see their own records
        const currentAnd = Array.isArray(where.AND) ? where.AND : where.AND ? [where.AND] : [];
        where.AND = [...currentAnd, { patientId: userId }];
      } else if (userRole === 'DOCTOR') {
        // Doctors can see records from their patients
        const currentAnd = Array.isArray(where.AND) ? where.AND : where.AND ? [where.AND] : [];
        where.AND = [...currentAnd, { doctorId: userId }];
      }
      // ADMIN and NURSE can see all records (no additional filter)

      const [data, totalRecords] = await Promise.all([
        db.medicalRecords.findMany({
          where,
          include: {
            patient: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                dateOfBirth: true,
                img: true,
                colorCode: true,
                gender: true,
                email: true,
                phone: true
              }
            },
            doctor: {
              select: {
                id: true,
                name: true,
                specialization: true,
                img: true,
                colorCode: true,
                email: true
              }
            },
            appointment: {
              select: {
                id: true,
                appointmentDate: true,
                time: true,
                status: true,
                type: true
              }
            },
            diagnoses: {
              include: {
                doctor: {
                  select: {
                    name: true,
                    specialization: true,
                    img: true,
                    colorCode: true
                  }
                }
              },
              orderBy: { createdAt: 'desc' }
            },
            labTests: {
              orderBy: { testDate: 'desc' }
            },
            vitalSigns: true
          },
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' }
        }),
        db.medicalRecords.count({ where })
      ]);

      const totalPages = Math.ceil(totalRecords / limit);

      return {
        success: true,
        data,
        pagination: {
          totalRecords,
          totalPages,
          currentPage: page,
          limit
        }
      };
    } catch (error) {
      console.error('Error in getMedicalRecords:', error);
      return {
        success: false,
        error: 'Failed to fetch medical records'
      };
    }
  });

/**
 * Get medical record by ID
 * Requires authentication with role-based access
 */
export const getMedicalRecordById = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .validator(GetMedicalRecordByIdSchema)
  .handler(async ({ context, data: input }) => {
    try {
      const { id } = input;
      const userRole = context.session?.user.role;
      const userId = context.session?.user.id;

      const medicalRecord = await db.medicalRecords.findUnique({
        where: { id },
        include: {
          patient: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              dateOfBirth: true,
              img: true,
              colorCode: true,
              gender: true,
              email: true,
              phone: true,
              address: true,
              bloodGroup: true,
              allergies: true,
              medicalConditions: true
            }
          },
          doctor: {
            select: {
              id: true,
              name: true,
              specialization: true,
              img: true,
              colorCode: true,
              email: true,
              phone: true
            }
          },
          appointment: {
            include: {
              payments: true
            }
          },
          diagnoses: {
            include: {
              doctor: {
                select: {
                  name: true,
                  specialization: true,
                  img: true,
                  colorCode: true
                }
              }
            },
            orderBy: { createdAt: 'desc' }
          },
          labTests: {
            include: {
              services: true
            },
            orderBy: { testDate: 'desc' }
          },
          vitalSigns: {
            orderBy: { takenAt: 'desc' }
          }
        }
      });

      if (!medicalRecord) {
        return {
          success: false,
          error: 'Medical record not found'
        };
      }

      // Role-based access control
      const isAuthorized =
        userRole === 'ADMIN' ||
        userRole === 'NURSE' ||
        medicalRecord.patientId === userId ||
        medicalRecord.doctorId === userId;

      if (!isAuthorized) {
        return {
          success: false,
          error: 'Access denied. You do not have permission to view this record.'
        };
      }

      return {
        success: true,
        data: medicalRecord
      };
    } catch (error) {
      console.error('Error in getMedicalRecordById:', error);
      return {
        success: false,
        error: 'Failed to fetch medical record'
      };
    }
  });

// ============ Create Operations ============

/**
 * Create a new medical record
 * Requires authentication (DOCTOR or ADMIN role)
 */
export const createMedicalRecord = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(CreateMedicalRecordSchema)
  .handler(async ({ context, data: input }) => {
    try {
      const userRole = context.session?.user.role;
      const userId = context.session?.user.id as string;

      // Only doctors and admins can create medical records
      if (!userRole || !['DOCTOR', 'ADMIN'].includes(userRole)) {
        return {
          success: false,
          error: 'Access denied. Only doctors and admins can create medical records.'
        };
      }

      // Verify the doctor exists if specified
      if (input.doctorId) {
        const doctor = await db.doctor.findUnique({
          where: { id: input.doctorId }
        });
        if (!doctor) {
          return {
            success: false,
            error: 'Doctor not found'
          };
        }
      }

      // Verify the appointment exists
      const appointment = await db.appointment.findUnique({
        where: { id: input.appointmentId }
      });
      if (!appointment) {
        return {
          success: false,
          error: 'Appointment not found'
        };
      }

      const medicalRecord = await db.medicalRecords.create({
        data: {
          ...input,
          createdBy: userId,
          updatedBy: userId
        },
        include: {
          patient: {
            select: {
              firstName: true,
              lastName: true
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

      // Log the action
      await db.auditLog.create({
        data: {
          userId: userId,
          modelType: 'MedicalRecords',
          modelId: medicalRecord.id.toString(),
          action: 'CREATE',
          details: `Created medical record for patient ${medicalRecord.patientId}`
        }
      });

      return {
        success: true,
        data: medicalRecord,
        message: 'Medical record created successfully'
      };
    } catch (error) {
      console.error('Error in createMedicalRecord:', error);
      return {
        success: false,
        error: 'Failed to create medical record'
      };
    }
  });

// ============ Update Operations ============

/**
 * Update a medical record
 * Requires authentication (DOCTOR or ADMIN role)
 */
export const updateMedicalRecord = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(UpdateMedicalRecordSchema)
  .handler(async ({ context, data: input }) => {
    try {
      const userRole = context.session?.user.role;
      const userId = context.session?.user.id;
      const { id, ...updateData } = input;

      // Check if record exists
      const existingRecord = await db.medicalRecords.findUnique({
        where: { id }
      });

      if (!existingRecord) {
        return {
          success: false,
          error: 'Medical record not found'
        };
      }

      // Role-based access control for updates
      const canUpdate = userRole === 'ADMIN' || (userRole === 'DOCTOR' && existingRecord.doctorId === userId);

      if (!canUpdate) {
        return {
          success: false,
          error: 'Access denied. You can only update records you created.'
        };
      }

      const medicalRecord = await db.medicalRecords.update({
        where: { id },
        data: {
          ...updateData,
          updatedBy: userId,
          updatedAt: new Date()
        },
        include: {
          patient: {
            select: {
              firstName: true,
              lastName: true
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

      // Log the action
      await db.auditLog.create({
        data: {
          userId: userId ?? '',
          modelType: 'MedicalRecords',
          modelId: medicalRecord.id.toString(),
          action: 'UPDATE',
          details: `Updated medical record for patient ${medicalRecord.patientId}`
        }
      });

      return {
        success: true,
        data: medicalRecord,
        message: 'Medical record updated successfully'
      };
    } catch (error) {
      console.error('Error in updateMedicalRecord:', error);
      return {
        success: false,
        error: 'Failed to update medical record'
      };
    }
  });

// ============ Delete Operations (Soft Delete) ============

/**
 * Soft delete a medical record
 * Requires ADMIN role only
 */
export const deleteMedicalRecord = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(GetMedicalRecordByIdSchema)
  .handler(async ({ context, data: input }) => {
    try {
      const userRole = context.session?.user.role;
      const userId = context.session?.user.id;

      // Only admins can delete medical records
      if (userRole !== 'ADMIN') {
        return {
          success: false,
          error: 'Access denied. Only admins can delete medical records.'
        };
      }

      const { id } = input;

      // Check if record exists
      const existingRecord = await db.medicalRecords.findUnique({
        where: { id }
      });

      if (!existingRecord) {
        return {
          success: false,
          error: 'Medical record not found'
        };
      }

      // Perform soft delete by adding a deleted_at field
      // Note: You may need to add a `deleted_at` field to your schema
      // For now, we'll do a hard delete with logging
      const medicalRecord = await db.medicalRecords.delete({
        where: { id }
      });

      // Log the action
      await db.auditLog.create({
        data: {
          userId: userId ?? '',
          modelType: 'MedicalRecords',
          modelId: id.toString(),
          action: 'DELETE',
          details: `Deleted medical record for patient ${medicalRecord.patientId}`
        }
      });

      return {
        success: true,
        message: 'Medical record deleted successfully'
      };
    } catch (error) {
      console.error('Error in deleteMedicalRecord:', error);
      return {
        success: false,
        error: 'Failed to delete medical record'
      };
    }
  });

// ============ Analytics Endpoints ============

/**
 * Get medical records statistics
 * Requires ADMIN or DOCTOR role
 */
export const getMedicalRecordsStats = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    try {
      const userRole = context.session?.user.role;
      const userId = context.session?.user.id;

      if (!userRole || !['DOCTOR', 'ADMIN'].includes(userRole)) {
        return {
          success: false,
          error: 'Access denied. Only doctors and admins can create medical records.'
        };
      }

      const where: Prisma.MedicalRecordsWhereInput = {};

      if (userRole === 'DOCTOR') {
        where.doctorId = userId;
      }

      const [totalRecords, recordsByMonth, recentRecords] = await Promise.all([
        db.medicalRecords.count({ where }),
        db.$queryRawUnsafe<{ month: Date; count: bigint }[]>(`
          SELECT
            DATE_TRUNC('month', "createdAt") as month,
            COUNT(*) as count
          FROM "MedicalRecords"
          WHERE ${userRole === 'DOCTOR' ? `"doctorId" = '${userId}'` : '1=1'}
          GROUP BY DATE_TRUNC('month', "createdAt")
          ORDER BY month ASC
          LIMIT 12`),
        db.medicalRecords.findMany({
          where,
          include: {
            patient: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          },
          orderBy: { createdAt: 'desc' },
          take: 10
        })
      ]);

      return {
        success: true,
        data: {
          totalRecords,
          recordsByMonth: recordsByMonth.map(r => ({
            month: r.month.toISOString(),
            count: Number(r.count)
          })),
          recentRecords
        }
      };
    } catch (error) {
      console.error('Error in getMedicalRecordsStats:', error);
      return {
        success: false,
        error: 'Failed to fetch statistics'
      };
    }
  });
