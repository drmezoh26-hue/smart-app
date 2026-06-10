import { createServerFn } from '@tanstack/react-start';
import { format } from 'date-fns';
import z from 'zod';

import type { Prisma } from '../generated/prisma/client';
import { authMiddleware, getSession } from '../lib/auth/functions';
import db from '../lib/db';
import { PatientFormSchema } from '../lib/schema';
import { AppointmentStatus, type ImmunizationStatus } from '../types/interfaces';
import { daysOfWeek, generateRandomColor } from '../utils';
import { processAppointments } from './appointment';

const GetPatientDashboardSchema = z.object({
  id: z.string().optional()
});

export const getPatientFullDataById = createServerFn({ method: 'GET' })
  .validator(
    z.object({
      identifier: z.string().min(1)
    })
  )
  .handler(async ({ data: input }) => {
    try {
      const { identifier } = input;

      const patient = await db.patient.findFirst({
        where: {
          OR: [{ id: identifier }, { email: identifier }],
          isDeleted: false
        },
        include: {
          _count: {
            select: {
              appointments: true,
              medicalRecords: true,
              payments: true
            }
          },
          appointments: {
            select: {
              id: true,
              appointmentDate: true,
              status: true,
              type: true,
              doctor: {
                select: {
                  id: true,
                  name: true,
                  specialization: true,
                  img: true
                }
              }
            },
            orderBy: {
              appointmentDate: 'desc'
            },
            take: 5
          },
          medicalRecords: {
            select: {
              id: true,
              createdAt: true,
              treatmentPlan: true,
              diagnosis: {
                select: {
                  diagnosis: true,
                  symptoms: true
                }
              }
            },
            orderBy: { createdAt: 'desc' },
            take: 3
          }
        }
      });

      if (!patient) {
        return {
          success: false,
          error: 'Patient not found'
        };
      }

      const lastVisit = patient.appointments[0]?.appointmentDate || null;
      const lastAppointment = patient.appointments[0] || null;

      return {
        success: true,
        data: {
          ...patient,
          totalAppointments: patient._count.appointments,
          totalMedicalRecords: patient._count.medicalRecords,
          totalPayments: patient._count.payments,
          lastVisit,
          lastAppointment
        }
      };
    } catch (error) {
      console.error('Error in getPatientFullDataById:', error);
      return {
        success: false,
        error: 'Failed to fetch patient data'
      };
    }
  });

// ============ Protected Endpoints (Auth Required) ============

/**
 * Get patient dashboard statistics - Requires authentication
 * Patients can view their own dashboard, staff can view patient dashboards
 */
export const getPatientDashboardStatistics = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .validator(GetPatientDashboardSchema)
  .handler(async ({ context, data: input }) => {
    try {
      const sessionUser = context.session?.user;
      let patientId = input.id;

      // If no patient ID provided, assume the authenticated user is the patient
      if (!patientId) {
        // Check if the authenticated user is a patient
        const patient = await db.patient.findUnique({
          where: { email: sessionUser?.email }
        });

        if (!patient) {
          return {
            success: false,
            error: 'Patient profile not found for this user'
          };
        }
        patientId = patient.id;
      } else {
        // If a specific patient ID is provided, check if user has permission
        const isAdmin = sessionUser?.role === 'ADMIN';
        const isStaff = ['NURSE', 'DOCTOR', 'LAB_TECHNICIAN', 'CASHIER'].includes(sessionUser?.role ?? 'DOCTOR');
        const patientRecord = await db.patient.findUnique({ where: { id: patientId as string } });
        const isOwnProfile = !!sessionUser?.email && sessionUser?.email === patientRecord?.email;

        if (!isAdmin && !isStaff && !isOwnProfile) {
          return {
            success: false,
            error: "You do not have permission to view this patient's dashboard"
          };
        }
      }

      // Fetch patient basic info
      const patientData = await db.patient.findUnique({
        where: { id: patientId },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          gender: true,
          img: true,
          colorCode: true,
          email: true,
          phone: true,
          dateOfBirth: true
        }
      });

      if (!patientData) {
        return {
          success: false,
          error: 'Patient not found'
        };
      }

      // Fetch appointments with doctor details
      const appointments = await db.appointment.findMany({
        where: { patientId: patientId },
        include: {
          doctor: {
            select: {
              id: true,
              name: true,
              img: true,
              specialization: true,
              colorCode: true
            }
          },
          patient: {
            select: {
              firstName: true,
              lastName: true,
              gender: true,
              dateOfBirth: true,
              img: true,
              colorCode: true
            }
          }
        },
        orderBy: { appointmentDate: 'desc' }
      });

      // Process appointment statistics
      const { appointmentCounts, monthlyData } = await processAppointments(
        appointments.map(apt => ({
          status: apt.status as AppointmentStatus,
          appointmentDate: apt.appointmentDate
        }))
      );

      const last5Records = appointments.slice(0, 5);

      // Get available doctors for today
      const today = daysOfWeek[new Date().getDay()];
      const availableDoctors = await db.doctor.findMany({
        select: {
          id: true,
          name: true,
          specialization: true,
          img: true,
          workingDays: true,
          colorCode: true,
          availabilityStatus: true
        },
        where: {
          workingDays: {
            some: {
              day: {
                equals: today,
                mode: 'insensitive'
              }
            }
          },
          availabilityStatus: 'Available',
          isDeleted: false
        },
        take: 4
      });

      // Get upcoming appointments
      const upcomingAppointments = await db.appointment.findMany({
        where: {
          patientId: patientId,
          appointmentDate: { gte: new Date() },
          status: { not: 'CANCELLED' }
        },
        include: {
          doctor: {
            select: {
              name: true,
              specialization: true,
              img: true
            }
          }
        },
        orderBy: { appointmentDate: 'asc' },
        take: 3
      });

      return {
        success: true,
        data: {
          patient: patientData,
          appointmentCounts,
          last5Records,
          totalAppointments: appointments.length,
          availableDoctors,
          monthlyData,
          upcomingAppointments
        }
      };
    } catch (error) {
      console.error('Error in getPatientDashboardStatistics:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Internal Server Error'
      };
    }
  });

/**
 * Get current patient profile - For the authenticated patient
 */
export const getMyPatientProfile = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    try {
      const userEmail = context.session?.user.email;

      const patient = await db.patient.findUnique({
        where: { email: userEmail, isDeleted: false },
        include: {
          appointments: {
            orderBy: { appointmentDate: 'desc' },
            take: 5,
            include: {
              doctor: {
                select: {
                  name: true,
                  specialization: true,
                  img: true
                }
              }
            }
          },
          medicalRecords: {
            orderBy: { createdAt: 'desc' },
            take: 3,
            include: {
              diagnosis: true,
              vitalSigns: true
            }
          },
          payments: {
            orderBy: { createdAt: 'desc' },
            take: 3
          },
          _count: {
            select: {
              appointments: true,
              medicalRecords: true,
              payments: true
            }
          }
        }
      });

      if (!patient) {
        return {
          success: false,
          error: 'Patient profile not found'
        };
      }

      // Calculate some stats
      const totalSpent = patient.payments.reduce((sum, payment) => sum + payment.amountPaid, 0);
      const pendingPayments = patient.payments.filter(p => p.status === 'UNPAID' || p.status === 'PART');

      return {
        success: true,
        data: {
          ...patient,
          stats: {
            totalAppointments: patient._count.appointments,
            totalMedicalRecords: patient._count.medicalRecords,
            totalPayments: patient._count.payments,
            totalSpent,
            pendingPaymentsCount: pendingPayments.length
          }
        }
      };
    } catch (error) {
      console.error('Error in getMyPatientProfile:', error);
      return {
        success: false,
        error: 'Failed to fetch patient profile'
      };
    }
  });

/**
 * Update patient profile - Requires authentication
 */
export const updatePatientProfile = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(
    z.object({
      firstName: z.string().optional(),
      lastName: z.string().optional(),
      phone: z.string().optional(),
      address: z.string().optional(),
      emergencyContactName: z.string().optional(),
      emergencyContactNumber: z.string().optional(),
      bloodGroup: z.string().optional(),
      allergies: z.string().optional(),
      medicalConditions: z.string().optional(),
      insuranceProvider: z.string().optional(),
      insuranceNumber: z.string().optional()
    })
  )
  .handler(async ({ context, data: input }) => {
    try {
      const userEmail = context.session?.user.email;

      const patient = await db.patient.findUnique({
        where: { email: userEmail }
      });

      if (!patient) {
        return {
          success: false,
          error: 'Patient not found'
        };
      }

      const updatedPatient = await db.patient.update({
        where: { id: patient.id },
        data: {
          ...input,
          updatedBy: context.session?.user.id,
          updatedAt: new Date()
        }
      });

      return {
        success: true,
        data: updatedPatient,
        message: 'Profile updated successfully'
      };
    } catch (error) {
      console.error('Error in updatePatientProfile:', error);
      return {
        success: false,
        error: 'Failed to update profile'
      };
    }
  });

/**
 * Get patient appointment history - Detailed view
 */
export const getPatientAppointmentHistory = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .validator(
    z.object({
      patientId: z.string(),
      doctorName: z.string().optional(),
      status: z.enum(AppointmentStatus).optional(),
      startDate: z.date().optional(),
      date: z.date(),
      endDate: z.date().optional()
    })
  )
  .handler(async ({ context, data: input }) => {
    try {
      const { patientId, status, startDate, endDate } = input;

      // Check permissions
      const sessionUser = context.session?.user;
      const isAdmin = sessionUser?.role === 'ADMIN';
      const isStaff = ['NURSE', 'DOCTOR', 'LAB_TECHNICIAN'].includes(sessionUser?.role ?? 'DOCTOR');
      const patientRecord = await db.patient.findUnique({ where: { id: patientId } });
      const isOwnProfile = !!sessionUser?.email && sessionUser?.email === patientRecord?.email;

      if (!isAdmin && !isStaff && !isOwnProfile) {
        return {
          success: false,
          error: "Unauthorized to view this patient's appointments"
        };
      }

      const where: Prisma.AppointmentWhereInput = { patientId: patientId };

      if (status) where.status = status;
      if (startDate) where.appointmentDate = { ...(where.appointmentDate as object | undefined), gte: startDate };
      if (endDate) where.appointmentDate = { ...(where.appointmentDate as object | undefined), lte: endDate };

      const appointments = await db.appointment.findMany({
        where,
        include: {
          doctor: {
            select: {
              id: true,
              name: true,
              specialization: true,
              img: true
            }
          },
          medicalRecords: {
            select: {
              id: true,
              createdAt: true,
              treatmentPlan: true
            }
          },
          payments: {
            select: {
              id: true,
              totalAmount: true,
              amountPaid: true,
              status: true,
              paymentDate: true
            }
          }
        },
        orderBy: { appointmentDate: 'desc' }
      });

      return {
        success: true,
        data: appointments,
        total: appointments.length
      };
    } catch (error) {
      console.error('Error in getPatientAppointmentHistory:', error);
      return {
        success: false,
        error: 'Failed to fetch appointment history'
      };
    }
  });

/**
 * Get patient medical records
 */
export const getPatientMedicalRecords = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .validator(
    z.object({
      patientId: z.string()
    })
  )
  .handler(async ({ context, data: input }) => {
    try {
      const { patientId } = input;

      // Check permissions
      const sessionUser = context.session?.user;
      const isDoctor = sessionUser?.role === 'DOCTOR';
      const isAdmin = sessionUser?.role === 'ADMIN';
      const patientRecord = await db.patient.findUnique({ where: { id: patientId } });
      const isOwnProfile = !!sessionUser?.email && sessionUser?.email === patientRecord?.email;

      if (!isDoctor && !isAdmin && !isOwnProfile) {
        return {
          success: false,
          error: 'Unauthorized to view medical records'
        };
      }

      const medicalRecords = await db.medicalRecords.findMany({
        where: { patientId: patientId },
        include: {
          diagnosis: true,
          vitalSigns: true,
          labTest: true,
          appointment: {
            select: {
              appointmentDate: true,
              type: true,
              doctor: {
                select: {
                  name: true,
                  specialization: true
                }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      return {
        success: true,
        data: medicalRecords,
        total: medicalRecords.length
      };
    } catch (error) {
      console.error('Error in getPatientMedicalRecords:', error);
      return {
        success: false,
        error: 'Failed to fetch medical records'
      };
    }
  });

// Validation Schemas
const CreatePatientSchema = PatientFormSchema.extend({
  createdBy: z.string().optional(),
  isDeleted: z.boolean().default(false),
  password: z.string().min(6).optional()
});

// Create New Patient
export const createNewPatient = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(CreatePatientSchema)
  .handler(async ({ context, data: input }) => {
    try {
      // Check if user has permission to create patients
      const allowedRoles = ['ADMIN', 'DOCTOR', 'NURSE'];
      if (!context.session?.user.role || !allowedRoles.includes(context.session.user.role)) {
        return {
          success: false,
          error: 'Unauthorized - Insufficient permissions'
        };
      }

      // Validate input data
      const validationResult = PatientFormSchema.safeParse(input);
      if (!validationResult.success) {
        return {
          success: false,
          error: `Invalid patient data: ${validationResult.error.message}`
        };
      }

      const patientData = validationResult.data;
      const { ...restPatientData } = patientData;

      // Generate a unique ID for the patient
      const patientId = `pat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Create patient in database
      const patient = await db.patient.create({
        data: {
          ...restPatientData,
          id: patientId,
          dateOfBirth: new Date(patientData.dateOfBirth),
          maritalStatus: patientData.maritalStatus || 'SINGLE',
          img:
            patientData.img ||
            `https://ui-avatars.com/api/?name=${patientData.firstName}+${patientData.lastName}&background=random`,
          colorCode: generateRandomColor(),
          createdBy: context.session?.user.id ?? '',
          isDeleted: false
        }
      });

      // Create Better Auth user account for the patient
      const { auth } = await import('@/lib/auth');

      let betterAuthUser;
      try {
        // Check if user already exists
        const { users: existingUsers } = await auth.api.listUsers({
          query: {
            searchField: 'email',
            searchValue: patientData.email
          }
        });
        const existingUser = existingUsers[0] ?? null;

        if (!existingUser) {
          // Create new user in Better Auth
          betterAuthUser = await auth.api.signUpEmail({
            body: {
              email: patientData.email,
              password: input.password || patientData.phone, // Use phone as default password
              name: `${patientData.firstName} ${patientData.lastName}`
            }
          });
          // Assign PATIENT role via direct DB update after creation
          if (betterAuthUser?.user?.id) {
            await db.user.update({
              where: { id: betterAuthUser.user.id },
              data: { role: 'PATIENT' }
            });
          }
        } else {
          // Update existing user's role to PATIENT
          await db.user.update({
            where: { id: existingUser.id },
            data: { role: 'PATIENT' }
          });
          betterAuthUser = existingUser;
        }
      } catch (authError) {
        console.error('Better Auth user creation error:', authError);
        // Don't fail the whole operation if auth user creation fails
        // Log the error but continue
      }

      // Audit log
      await db.auditLog.create({
        data: {
          userId: context.session?.user.id ?? '',
          modelType: 'Patient',
          modelId: patient.id,
          action: 'CREATE',
          details: `Created patient: ${patient.firstName} ${patient.lastName}`
        }
      });

      return {
        success: true,
        data: {
          ...patient,
          authUser: betterAuthUser
        },
        message: 'Patient created successfully'
      };
    } catch (error) {
      console.error('Create patient error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create patient'
      };
    }
  });

// Get Patient by ID
export const getPatientById = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ context, data: input }) => {
    try {
      const { id } = input;

      // Check permissions
      const isAdmin = context.session?.user.role === 'ADMIN';
      const isStaff = ['DOCTOR', 'NURSE'].includes(context.session?.user.role ?? '');
      const patientRecord = await db.patient.findUnique({ where: { id } });
      const isOwnProfile = !!context.session?.user.email && context.session.user.email === patientRecord?.email;

      if (!isAdmin && !isStaff && !isOwnProfile) {
        return {
          success: false,
          error: 'Unauthorized to view this patient'
        };
      }

      const patient = await db.patient.findUnique({
        where: { id, isDeleted: false },
        include: {
          appointments: {
            take: 5,
            orderBy: { appointmentDate: 'desc' },
            include: {
              doctor: {
                select: {
                  name: true,
                  specialization: true,
                  img: true
                }
              }
            }
          },
          medicalRecords: {
            take: 3,
            orderBy: { createdAt: 'desc' },
            include: {
              diagnosis: true,
              vitalSigns: true
            }
          },
          payments: {
            take: 3,
            orderBy: { createdAt: 'desc' }
          },
          _count: {
            select: {
              appointments: true,
              medicalRecords: true,
              payments: true
            }
          }
        }
      });

      if (!patient) {
        return {
          success: false,
          error: 'Patient not found'
        };
      }

      // Get Better Auth user info
      const { auth } = await import('@/lib/auth');
      let authUser = null;

      try {
        const { users } = await auth.api.listUsers({
          query: {
            searchField: 'email',
            searchValue: patient.email
          }
        });
        authUser = users[0];
      } catch (error) {
        console.error('Failed to fetch auth user:', error);
      }

      return {
        success: true,
        data: {
          ...patient,
          authUser,
          stats: {
            totalAppointments: patient._count.appointments,
            totalMedicalRecords: patient._count.medicalRecords,
            totalPayments: patient._count.payments
          }
        }
      };
    } catch (error) {
      console.error('Get patient error:', error);
      return {
        success: false,
        error: 'Failed to fetch patient'
      };
    }
  });

// Get All Patients with Pagination
export const getAllPatients = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .validator(
    z.object({
      page: z.number().min(1).default(1),
      limit: z.number().min(1).max(100).default(10),
      search: z.string().optional(),
      status: z.enum(['active', 'deleted']).optional()
    })
  )
  .handler(async ({ context, data: input }) => {
    try {
      // Check permissions
      const allowedRoles: string[] = ['ADMIN', 'DOCTOR', 'NURSE'];
      if (!context.session?.user.role || !allowedRoles.includes(context.session.user.role)) {
        return {
          success: false,
          error: 'Unauthorized to view patients list'
        };
      }

      const { page, limit, search, status } = input;
      const skip = (page - 1) * limit;

      const where: Prisma.PatientWhereInput = {};

      if (status === 'deleted') {
        where.isDeleted = true;
      } else {
        where.isDeleted = false;
      }

      if (search) {
        where.OR = [
          { firstName: { contains: search, mode: 'insensitive' } },
          { lastName: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search, mode: 'insensitive' } }
        ];
      }

      const [patients, totalRecords] = await Promise.all([
        db.patient.findMany({
          where,
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            gender: true,
            dateOfBirth: true,
            img: true,
            colorCode: true,
            createdAt: true,
            isDeleted: true,
            appointments: {
              orderBy: { appointmentDate: 'desc' },
              take: 1,
              select: {
                appointmentDate: true,
                status: true
              }
            },
            _count: {
              select: {
                appointments: true
              }
            }
          },
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' }
        }),
        db.patient.count({ where })
      ]);

      const totalPages = Math.ceil(totalRecords / limit);

      // Format patient data
      const formattedPatients = patients.map(patient => ({
        ...patient,
        lastVisit: patient.appointments[0]?.appointmentDate || null,
        lastVisitStatus: patient.appointments[0]?.status || null,
        totalAppointments: patient._count.appointments
      }));

      return {
        success: true,
        data: formattedPatients,
        pagination: {
          totalRecords,
          totalPages,
          currentPage: page,
          limit
        }
      };
    } catch (error) {
      console.error('Get all patients error:', error);
      return {
        success: false,
        error: 'Failed to fetch patients'
      };
    }
  });

// Soft Delete Patient
export const deletePatient = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ context, data: input }) => {
    try {
      // Only admin can delete patients
      if (context.session?.user.role !== 'ADMIN') {
        return {
          success: false,
          error: 'Unauthorized - Admin access required'
        };
      }

      const { id } = input;

      // Soft delete patient
      const patient = await db.patient.update({
        where: { id },
        data: {
          isDeleted: true,
          updatedBy: context.session?.user.id ?? '',
          updatedAt: new Date()
        }
      });

      // Audit log
      await db.auditLog.create({
        data: {
          userId: context.session?.user.id ?? '',
          modelType: 'Patient',
          modelId: patient.id,
          action: 'DELETE',
          details: `Soft deleted patient: ${patient.firstName} ${patient.lastName}`
        }
      });

      return {
        success: true,
        data: patient,
        message: 'Patient deleted successfully'
      };
    } catch (error) {
      console.error('Delete patient error:', error);
      return {
        success: false,
        error: 'Failed to delete patient'
      };
    }
  });

// Restore Patient
export const restorePatient = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(z.object({ id: z.string() }))
  .handler(async ({ context, data: input }) => {
    try {
      // Only admin can restore patients
      if (context.session?.user.role !== 'ADMIN') {
        return {
          success: false,
          error: 'Unauthorized - Admin access required'
        };
      }

      const { id } = input;

      const patient = await db.patient.update({
        where: { id },
        data: {
          isDeleted: false,
          updatedBy: context.session?.user.id ?? '',
          updatedAt: new Date()
        }
      });

      await db.auditLog.create({
        data: {
          userId: context.session?.user.id ?? '',
          modelType: 'Patient',
          modelId: patient.id,
          action: 'RESTORE',
          details: `Restored patient: ${patient.firstName} ${patient.lastName}`
        }
      });

      return {
        success: true,
        data: patient,
        message: 'Patient restored successfully'
      };
    } catch (error) {
      console.error('Restore patient error:', error);
      return {
        success: false,
        error: 'Failed to restore patient'
      };
    }
  });

// Get Patient Statistics
export const getPatientStatistics = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    try {
      const isAdmin = context.session?.user.role === 'ADMIN';

      const where = isAdmin ? {} : { isDeleted: false };

      const [totalPatients, activePatients, patientsByGender, recentPatients, patientsByBloodGroup] = await Promise.all(
        [
          db.patient.count({ where: { ...where, isDeleted: false } }),
          db.patient.count({
            where: {
              ...where,
              isDeleted: false,
              appointments: {
                some: {
                  appointmentDate: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
                }
              }
            }
          }),
          db.patient.groupBy({
            by: ['gender'],
            where: { ...where, isDeleted: false },
            _count: true
          }),
          db.patient.findMany({
            where: { ...where, isDeleted: false },
            orderBy: { createdAt: 'desc' },
            take: 5,
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              createdAt: true,
              img: true
            }
          }),
          db.patient.groupBy({
            by: ['bloodGroup'],
            where: { ...where, isDeleted: false, bloodGroup: { not: null } },
            _count: true
          })
        ]
      );

      return {
        success: true,
        data: {
          totalPatients,
          activePatients,
          inactivePatients: totalPatients - activePatients,
          genderDistribution: patientsByGender,
          bloodGroupDistribution: patientsByBloodGroup,
          recentPatients
        }
      };
    } catch (error) {
      console.error('Get patient statistics error:', error);
      return {
        success: false,
        error: 'Failed to fetch statistics'
      };
    }
  });

// Types
export interface HealthInsights {
  bmi: number;
  bmiStatus: string;
  avgSystolic: number;
  avgDiastolic: number;
  bpStatus: string;
  avgHeartRate: number;
  hrStatus: string;
  avgOxygen: number;
  oxygenStatus: string;
}

export interface VitalsHistory {
  label: string;
  date: string;
  systolic: number;
  diastolic: number;
  heartRate: number;
  oxygenLevel: number;
  temperature: number;
}

export interface GrowthDataPoint {
  date: string;
  weight: number;
  height: number;
  weightPercentile5: number;
  weightPercentile50: number;
  weightPercentile95: number;
  heightPercentile5: number;
  heightPercentile50: number;
  heightPercentile95: number;
}

export interface ImmunizationRecord {
  id: string;
  patientId: string;
  vaccineName: string;
  dueDate: string;
  status: ImmunizationStatus;
  dateAdministered?: Date;
  notes?: string;
}

export interface AppointmentHistory {
  id: string;
  doctorName: string;
  date: Date;
  status: AppointmentStatus;
  type: string;
}

// Get patient health insights
export const getPatientHealthInsights = createServerFn({ method: 'GET' })
  .validator(z.object({ patientId: z.string() }))
  .handler(async ({ data: input }) => {
    const session = await getSession();
    if (!session) {
      throw new Error('Unauthorized');
    }

    const patient = await db.patient.findUnique({
      where: { id: input.patientId },
      include: {
        vitalSigns: {
          orderBy: { takenAt: 'desc' },
          take: 30
        },
        growthMeasurements: {
          orderBy: { date: 'desc' },
          take: 1
        }
      }
    });

    if (!patient) {
      throw new Error('Patient not found');
    }

    // Calculate BMI
    const latestGrowth = patient.growthMeasurements[0];
    const bmi = latestGrowth ? latestGrowth.weight / (latestGrowth.height / 100) ** 2 : 0;
    const bmiStatus = bmi < 18.5 ? 'low' : bmi >= 25 ? 'high' : 'normal';

    // Calculate vitals averages
    const vitals = patient.vitalSigns;
    const avgSystolic = vitals.reduce((acc, v) => acc + v.systolic, 0) / (vitals.length || 1);
    const avgDiastolic = vitals.reduce((acc, v) => acc + v.diastolic, 0) / (vitals.length || 1);
    const avgHeartRate = vitals.reduce((acc, v) => acc + v.heartRate, 0) / (vitals.length || 1);
    const avgOxygen = vitals.reduce((acc, v) => acc + (v.oxygenSaturation || 0), 0) / (vitals.length || 1);

    const bpStatus = avgSystolic > 120 ? 'elevated' : avgSystolic < 90 ? 'low' : 'normal';
    const hrStatus = avgHeartRate > 100 ? 'high' : avgHeartRate < 60 ? 'low' : 'normal';
    const oxygenStatus = avgOxygen < 95 ? 'low' : 'normal';

    return {
      bmi: Math.round(bmi * 10) / 10,
      bmiStatus,
      avgSystolic: Math.round(avgSystolic),
      avgDiastolic: Math.round(avgDiastolic),
      bpStatus,
      avgHeartRate: Math.round(avgHeartRate),
      hrStatus,
      avgOxygen: Math.round(avgOxygen),
      oxygenStatus
    };
  });

// Get patient vitals history
export const getPatientVitalsHistory = createServerFn({ method: 'GET' })
  .validator(z.object({ patientId: z.string() }))
  .handler(async ({ data: input }) => {
    const session = await getSession();
    if (!session) {
      throw new Error('Unauthorized');
    }

    const vitals = await db.vitalSigns.findMany({
      where: { patientId: input.patientId },
      orderBy: { takenAt: 'asc' },
      take: 30
    });

    return vitals.map(v => ({
      label: format(v.takenAt, 'MMM dd'),
      date: format(v.takenAt, 'yyyy-MM-dd'),
      systolic: v.systolic,
      diastolic: v.diastolic,
      heartRate: v.heartRate,
      oxygenLevel: v.oxygenSaturation || 0,
      temperature: v.bodyTemperature
    }));
  });

// Get patient growth data
export const getPatientGrowthData = createServerFn({ method: 'GET' })
  .validator(z.object({ patientId: z.string() }))
  .handler(async ({ data: input }) => {
    const session = await getSession();
    if (!session) {
      throw new Error('Unauthorized');
    }

    const growthData = await db.growthMeasurement.findMany({
      where: { patientId: input.patientId },
      orderBy: { date: 'asc' }
    });

    // Calculate WHO percentiles (simplified)
    return growthData.map(g => ({
      date: format(g.date, 'MMM yyyy'),
      weight: g.weight,
      height: g.height,
      weightPercentile5: g.weight * 0.85,
      weightPercentile50: g.weight,
      weightPercentile95: g.weight * 1.15,
      heightPercentile5: g.height * 0.95,
      heightPercentile50: g.height,
      heightPercentile95: g.height * 1.05
    }));
  });

// Get patient immunizations
export const getPatientImmunizations = createServerFn({ method: 'GET' })
  .validator(z.object({ patientId: z.string() }))
  .handler(async ({ data: input }) => {
    const session = await getSession();
    if (!session) {
      throw new Error('Unauthorized');
    }

    const immunizations = await db.immunizationRecord.findMany({
      where: { patientId: input.patientId },
      orderBy: { dateAdministered: 'asc' }
    });

    return immunizations.map(imm => ({
      id: imm.id,
      patientId: imm.patientId,
      vaccineName: imm.vaccineName,
      dueDate: format(imm.dateAdministered, 'MMM dd, yyyy'),
      administeredDate: imm.dateAdministered ? format(imm.dateAdministered, 'MMM dd, yyyy') : undefined,
      status: imm.dateAdministered ? 'COMPLETED' : ('PENDING' as ImmunizationStatus),
      notes: imm.notes || undefined
    }));
  });

// Get patient appointment history
export const getPatientAppointmentHistoryFn = createServerFn({ method: 'GET' })
  .validator(z.object({ patientId: z.string() }))
  .handler(async ({ data: input }) => {
    const session = await getSession();
    if (!session) {
      throw new Error('Unauthorized');
    }

    const appointments = await db.appointment.findMany({
      where: { patientId: input.patientId },
      include: {
        doctor: {
          select: { name: true }
        }
      },
      orderBy: { appointmentDate: 'desc' },
      take: 10
    });

    return appointments.map(apt => ({
      id: apt.id,
      doctorName: apt.doctor.name,
      date: format(apt.appointmentDate, 'MMM dd, yyyy'),
      status: apt.status,
      type: apt.type
    }));
  });
