import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import db from '@/lib/db';
import { daysOfWeek } from '@/utils';

import { Prisma } from '../generated/prisma/client';
import { authMiddleware, ensureSession } from '../lib/auth/functions';
import { processAppointments } from './appointment';

// Validation Schemas
const GetAllDoctorsSchema = z.object({
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(10),
  search: z.string().optional()
});

const GetDoctorByIdSchema = z.object({
  id: z.string().min(1)
});

// Get all doctors with pagination
export const getAllDoctors = createServerFn({ method: 'GET' })
  .validator(GetAllDoctorsSchema)
  .handler(async ({ data: input }) => {
    try {
      const { page, limit, search } = input;
      const skip = (page - 1) * limit;

      const [doctors, totalRecords] = await Promise.all([
        db.doctor.findMany({
          where: search
            ? {
                OR: [
                  { name: { contains: search, mode: 'insensitive' } },
                  { specialization: { contains: search, mode: 'insensitive' } },
                  { email: { contains: search, mode: 'insensitive' } }
                ]
              }
            : {},
          include: {
            workingDays: true,
            appointments: {
              select: {
                id: true,
                status: true,
                appointmentDate: true
              },
              take: 5,
              orderBy: { appointmentDate: 'desc' }
            }
          },
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' }
        }),
        db.doctor.count({
          where: search
            ? {
                OR: [
                  { name: { contains: search, mode: 'insensitive' } },
                  { specialization: { contains: search, mode: 'insensitive' } },
                  { email: { contains: search, mode: 'insensitive' } }
                ]
              }
            : {}
        })
      ]);

      const totalPages = Math.ceil(totalRecords / limit);

      return {
        success: true,
        data: doctors,
        totalRecords,
        totalPages,
        currentPage: page,
        limit
      };
    } catch (error) {
      console.error('Error in getAllDoctors:', error);
      return {
        success: false,
        error: 'Failed to fetch doctors',
        status: 500
      };
    }
  });

// Get doctor dashboard stats
export const getDoctorDashboardStats = createServerFn({ method: 'GET' })
  .middleware([authMiddleware]) // Protect this route
  .handler(async ({ context }) => {
    try {
      const userId = context.session?.user.id;

      if (!context.session?.user) {
        return {
          success: false,
          error: 'Unauthorized',
          status: 401
        };
      }

      const todayDate = new Date().getDay();
      const today = daysOfWeek[todayDate];

      const [totalPatient, totalNurses, appointments, doctors] = await Promise.all([
        db.patient.count(),
        db.staff.count({ where: { role: 'NURSE', isDeleted: false } }),
        db.appointment.findMany({
          where: {
            doctorId: userId,
            appointmentDate: { lte: new Date() }
          },
          include: {
            patient: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                gender: true,
                dateOfBirth: true,
                colorCode: true,
                img: true
              }
            },
            doctor: {
              select: {
                id: true,
                name: true,
                specialization: true,
                img: true,
                colorCode: true
              }
            }
          },
          orderBy: { appointmentDate: 'desc' }
        }),
        db.doctor.findMany({
          where: {
            workingDays: {
              some: { day: { equals: today, mode: 'insensitive' } }
            },
            availabilityStatus: 'Available',
            isDeleted: false
          },
          select: {
            id: true,
            name: true,
            specialization: true,
            img: true,
            colorCode: true,
            workingDays: true
          },
          take: 5
        })
      ]);

      const { appointmentCounts, monthlyData } = await processAppointments(appointments);
      const last5Records = appointments.slice(0, 5);

      return {
        success: true,
        data: {
          totalNurses,
          totalPatient,
          appointmentCounts,
          last5Records,
          availableDoctors: doctors,
          totalAppointment: appointments.length,
          monthlyData
        }
      };
    } catch (error) {
      console.error('Error in getDoctorDashboardStats:', error);
      return {
        success: false,
        error: 'Internal Server Error',
        status: 500
      };
    }
  });

// Get doctor by ID
export const getDoctorById = createServerFn({ method: 'GET' })
  .validator(GetDoctorByIdSchema)
  .handler(async ({ data: input }) => {
    try {
      const { id } = input;

      const [doctor, totalAppointment] = await Promise.all([
        db.doctor.findUnique({
          where: { id, isDeleted: false },
          include: {
            workingDays: {
              orderBy: { day: 'asc' }
            },
            appointments: {
              include: {
                patient: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    gender: true,
                    img: true,
                    colorCode: true
                  }
                },
                doctor: {
                  select: {
                    name: true,
                    specialization: true,
                    img: true,
                    colorCode: true
                  }
                }
              },
              orderBy: { appointmentDate: 'desc' },
              take: 10
            },
            ratings: {
              include: {
                patient: {
                  select: {
                    firstName: true,
                    lastName: true
                  }
                }
              },
              orderBy: { createdAt: 'desc' }
            }
          }
        }),
        db.appointment.count({
          where: { doctorId: id }
        })
      ]);

      if (!doctor) {
        return {
          success: false,
          error: 'Doctor not found',
          status: 404
        };
      }

      // Calculate average rating
      const totalRatings = doctor.ratings.length;
      const sumRatings = doctor.ratings.reduce((sum, rating) => sum + rating.rating, 0);
      const averageRating = totalRatings > 0 ? sumRatings / totalRatings : 0;

      return {
        success: true,
        data: {
          ...doctor,
          totalAppointment,
          averageRating: Number((Math.round(averageRating * 10) / 10).toFixed(1)),
          totalRatings
        }
      };
    } catch (error) {
      console.error('Error in getDoctorById:', error);
      return {
        success: false,
        error: 'Failed to fetch doctor',
        status: 500
      };
    }
  });

// Get available doctors
export const getAvailableDoctors = createServerFn({ method: 'GET' }).handler(async () => {
  try {
    const todayDate = new Date().getDay();
    const today = daysOfWeek[todayDate];

    const doctors = await db.doctor.findMany({
      where: {
        workingDays: {
          some: { day: { equals: today, mode: 'insensitive' } }
        },
        availabilityStatus: 'Available',
        isDeleted: false
      },
      select: {
        id: true,
        name: true,
        specialization: true,
        img: true,
        colorCode: true,
        workingDays: true,
        email: true,
        phone: true
      },
      take: 3
    });

    return {
      success: true,
      data: doctors
    };
  } catch (error) {
    console.error('Error in getAvailableDoctors:', error);
    return {
      success: false,
      error: 'Failed to fetch available doctors'
    };
  }
});

// Get doctor ratings
export const getDoctorRatings = createServerFn({ method: 'GET' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data: input }) => {
    try {
      const { id } = input;

      const ratings = await db.rating.findMany({
        where: { staffId: id },
        include: {
          patient: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              img: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      const totalRatings = ratings.length;
      const sumRatings = ratings.reduce((sum, el) => sum + el.rating, 0);
      const averageRating = totalRatings > 0 ? sumRatings / totalRatings : 0;

      return {
        success: true,
        data: {
          ratings,
          totalRatings,
          averageRating: Number((Math.round(averageRating * 10) / 10).toFixed(1))
        }
      };
    } catch (error) {
      console.error('Error in getDoctorRatings:', error);
      return {
        success: false,
        error: 'Failed to fetch ratings'
      };
    }
  });

// Update doctor availability
export const updateDoctorAvailability = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      doctorId: z.string(),
      status: z.enum(['Available', 'Busy', 'On Leave'])
    })
  )
  .handler(async ({ data: input }) => {
    try {
      const session = await ensureSession(); // Throws if unauthorized

      if (!session?.user) {
        return {
          success: false,
          error: 'Unauthorized',
          status: 401
        };
      }

      const { doctorId, status } = input;

      const updatedDoctor = await db.doctor.update({
        where: { id: doctorId },
        data: {
          availabilityStatus: status,
          updatedBy: session.user.id,
          updatedAt: new Date()
        }
      });

      return {
        success: true,
        data: updatedDoctor
      };
    } catch (error) {
      console.error('Error in updateDoctorAvailability:', error);
      return {
        success: false,
        error: 'Failed to update availability'
      };
    }
  });

export const updateDoctor = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      id: z.string(),
      name: z.string(),
      specialization: z.string(),
      licenseNumber: z.string(),
      phone: z.string(),
      address: z.string(),
      department: z.string(),
      img: z.string(),
      colorCode: z.string(),
      availabilityStatus: z.enum(['Available', 'Busy', 'On Leave']),
      type: z.enum(['FULL', 'PART']),
      appointmentPrice: z.number()
    })
  )
  .handler(async ({ data: input }) => {
    try {
      const session = await ensureSession(); // Throws if unauthorized
      const {
        id,
        name,
        specialization,
        licenseNumber,
        phone,
        address,
        department,
        img,
        colorCode,
        availabilityStatus,
        type
      } = input;

      const updatedDoctor = await db.doctor.update({
        where: { id },
        data: {
          name,
          specialization,
          licenseNumber,
          phone,
          address,
          department,
          img,
          colorCode,
          availabilityStatus,
          type,
          updatedBy: session.user.id,
          updatedAt: new Date()
        }
      });

      return {
        success: true,
        data: updatedDoctor,
        message: 'Doctor updated successfully'
      };
    } catch (error) {
      console.error('Error in updateDoctor:', error);
      return {
        success: false,
        error: 'Failed to update doctor'
      };
    }
  });
export const createDoctor = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      name: z.string(),
      email: z.email(),
      specialization: z.string(),
      licenseNumber: z.string(),
      phone: z.string(),
      address: z.string(),
      department: z.string(),
      img: z.string().optional(),
      colorCode: z.string().optional(),
      availabilityStatus: z.enum(['Available', 'Busy', 'On Leave']).default('Available'),
      type: z.enum(['FULL', 'PART']).default('FULL'),
      appointmentPrice: z.number().default(0)
    })
  )
  .handler(async ({ data: input }) => {
    try {
      const session = await ensureSession();

      const doctor = await db.doctor.create({
        data: {
          ...input,
          id: crypto.randomUUID(),
          createdBy: session.user.id,
          updatedBy: session.user.id
        }
      });

      return {
        success: true,
        data: doctor,
        message: 'Doctor created successfully'
      };
    } catch (error) {
      console.error('Error in createDoctor:', error);
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        return {
          success: false,
          error: 'A doctor with this email or license number already exists'
        };
      }
      return {
        success: false,
        error: 'Failed to create doctor'
      };
    }
  });
