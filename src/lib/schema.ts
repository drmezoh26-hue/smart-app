import { z } from 'zod';

import { AppointmentStatus } from '../generated/prisma/enums';

export const PatientFormSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(2, 'First name must be at least 2 characters')
    .max(30, "First name can't be more than 50 characters"),
  lastName: z
    .string()
    .trim()
    .min(2, 'dLast name must be at least 2 characters')
    .max(30, "First name can't be more than 50 characters"),
  dateOfBirth: z.coerce.date(),
  gender: z.enum(['MALE', 'FEMALE'], { message: 'Gender is required' }),

  phone: z.string().min(10, 'Enter phone number').max(10, 'Enter phone number'),
  email: z.email('Invalid email address.'),
  address: z
    .string()
    .min(5, 'Address must be at least 5 characters')
    .max(500, 'Address must be at most 500 characters'),
  maritalStatus: z.enum(['MARRIED', 'SINGLE', 'DIVORCED', 'WIDOWED'], {
    message: 'Marital status is required.'
  }),
  emergencyContactName: z
    .string()
    .min(2, 'Emergency contact name is required.')
    .max(50, 'Emergency contact must be at most 50 characters'),
  emergencyContactNumber: z.string().min(10, 'Enter phone number').max(10, 'Enter phone number'),
  relation: z.enum(['mother', 'father', 'husband', 'wife', 'other'], {
    message: 'Relations with contact person required'
  }),
  bloodGroup: z.enum(['A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG']).optional(),
  allergies: z.string().optional(),
  medicalConditions: z.string().optional(),
  medicalHistory: z.string().optional(),
  insuranceProvider: z.string().optional(),
  insuranceNumber: z.string().optional(),
  privacyConsent: z
    .boolean()
    .default(false)
    .refine(val => val === true, {
      message: 'You must agree to the privacy policy.'
    }),
  serviceConsent: z
    .boolean()
    .default(false)
    .refine(val => val === true, {
      message: 'You must agree to the terms of service.'
    }),
  medicalConsent: z
    .boolean()
    .default(false)
    .refine(val => val === true, {
      message: 'You must agree to the medical treatment terms.'
    }),
  img: z.string().optional()
});

export const AppointmentSchema = z.object({
  doctorId: z.string().min(1, 'Select physician'),
  type: z.string().min(1, 'Select type of appointment'),
  appointmentDate: z.string().min(1, 'Select appointment date'),
  time: z.string().min(1, 'Select appointment time'),
  patientId: z.string().min(1, 'Select patient'),
  note: z.string().optional()
});

export const DoctorSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(50, 'Name must be at most 50 characters'),
  phone: z.string().min(10, 'Enter phone number').max(10, 'Enter phone number'),
  email: z.email('Invalid email address.'),
  address: z
    .string()
    .min(5, 'Address must be at least 5 characters')
    .max(500, 'Address must be at most 500 characters'),
  specialization: z.string().min(2, 'Specialization is required.'),
  licenseNumber: z.string().min(2, 'License number is required'),
  type: z.enum(['FULL', 'PART'], { message: 'Type is required.' }),
  department: z.string().min(2, 'Department is required.'),
  img: z.string().optional(),
  password: z.string().min(8, { message: 'Password must be at least 8 characters long!' }).optional().or(z.literal(''))
});

export const workingDaySchema = z.object({
  day: z.enum(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']),
  startTime: z.string(),
  closeTime: z.string()
});
export const WorkingDaysSchema = z.array(workingDaySchema).optional();

export const StaffSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(50, 'Name must be at most 50 characters'),
  role: z.enum(['NURSE', 'LAB_TECHNICIAN'], { message: 'Role is required.' }),
  phone: z.string().min(10, 'Contact must be 10-digits').max(10, 'Contact must be 10-digits'),
  email: z.email('Invalid email address.'),
  address: z
    .string()
    .min(5, 'Address must be at least 5 characters')
    .max(500, 'Address must be at most 500 characters'),
  licenseNumber: z.string().optional(),
  department: z.string().optional(),
  img: z.string().optional(),
  password: z.string().min(8, { message: 'Password must be at least 8 characters long!' }).optional().or(z.literal(''))
});

export const VitalSignsSchema = z.object({
  patientId: z.string(),
  medicalId: z.string(),
  takenAt: z.coerce.date(),
  bodyTemperature: z.coerce.number({
    message: 'Enter recorded body temperature'
  }),
  heartRate: z.coerce.number({ message: 'Enter recorded heartbeat rate' }),
  systolic: z.coerce.number({
    message: 'Enter recorded systolic blood pressure'
  }),
  diastolic: z.coerce.number({
    message: 'Enter recorded diastolic blood pressure'
  }),
  respiratoryRate: z.coerce.number().optional(),
  oxygenSaturation: z.coerce.number().optional(),
  weight: z.coerce.number({ message: 'Enter recorded weight (Kg)' }),
  height: z.coerce.number({ message: 'Enter recorded height (Cm)' })
});

export const DiagnosisSchema = z.object({
  patientId: z.string(),
  medicalId: z.string(),
  doctorId: z.string(),
  symptoms: z.string({ message: 'Symptoms required' }),
  diagnosis: z.string({ message: 'Diagnosis required' }),
  notes: z.string().optional(),
  prescribedMedications: z.string().optional(),
  followUpPlan: z.string().optional()
});

export const PaymentSchema = z.object({
  id: z.string(),
  patientId: z.string(),
  appointmentId: z.string(),
  billDate: z.coerce.date(),
  paymentDate: z.coerce.date(),
  discount: z.coerce.number({ message: 'discount' }),
  totalAmount: z.coerce.number(),
  paymentMethod: z.enum(['CASH', 'CARD']),
  status: z.enum(['PAID', 'UNPAID', 'PART']),
  receiptNumber: z.string().optional(),
  amountPaid: z.coerce.number()
});

export const CreatePaymentSchema = z.object({
  patientId: z.string().uuid(),
  appointmentId: z.string().uuid(),
  billDate: z.coerce.date(),
  paymentDate: z.coerce.date(),
  discount: z.number().default(0),
  totalAmount: z.number(),
  amountPaid: z.number().default(0),
  paymentMethod: z.enum(['CASH', 'CARD']).default('CASH'),
  status: z.enum(['PAID', 'UNPAID', 'PART']).default('UNPAID')
});

export const UpdatePaymentSchema = z.object({
  id: z.uuid(),
  amountPaid: z.number().optional(),
  paymentDate: z.coerce.date().optional(),
  paymentMethod: z.enum(['CASH', 'CARD']).optional(),
  status: z.enum(['PAID', 'UNPAID', 'PART']).optional(),
  discount: z.number().optional(),
  totalAmount: z.number().optional(),
  updatedBy: z.string().optional(),
  receiptNumber: z.string().optional()
});

export const PatientBillSchema = z.object({
  billId: z.string(),
  serviceId: z.string(),
  serviceDate: z.string(),
  appointmentId: z.string(),
  quantity: z.coerce.number({ message: 'Quantity is required' }),
  unitCost: z.coerce.number({ message: 'Unit cost is required' }),
  totalCost: z.coerce.number({ message: 'Total cost is required' })
});

export const ServicesSchema = z.object({
  serviceName: z.string({ message: 'Service name is required' }),
  price: z.coerce.number({ message: 'Service price is required' }),
  description: z.string({ message: 'Service description is required' })
});
export const AppointmentStatusSchema = z.enum(AppointmentStatus);

export const AppointmentTypeSchema = z.enum(['General', 'Emergency', 'Follow-up', 'Consultation']);
export const reviewSchema = z.object({
  patientId: z.string(),
  staffId: z.string(),
  rating: z.number().min(1).max(5),
  comment: z
    .string()
    .min(1, 'Review must be at least 10 characters long')
    .max(500, 'Review must not exceed 500 characters')
});

export type AppointmentType = z.infer<typeof AppointmentSchema>;

export const CreateAppointmentSchema = z.object({
  patientId: z.string(),
  doctorId: z.string(),
  serviceId: z.string().optional(),
  appointmentDate: z.coerce.date(),
  time: z.string(),
  type: AppointmentTypeSchema,
  reason: z.string(),
  note: z.string(),
  duration: z.number().int().default(30)
});

export const ListAppointmentsSchema = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
  date: z.coerce.date().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  status: AppointmentStatusSchema.optional(),
  doctorId: z.string().optional(),
  patientId: z.string().optional(),
  type: AppointmentTypeSchema.optional(),
  search: z.string().optional()
});

export const UpdateAppointmentStatusSchema = z.object({
  id: z.string(),
  status: AppointmentStatusSchema,
  note: z.string().optional(),
  cancellationReason: z.string().optional(),
  rescheduledTo: z.coerce.date().optional()
});

export const GetAppointmentByIdSchema = z.object({
  id: z.string()
});

export const UpdateAppointmentSchema = z.object({
  id: z.string(),
  doctorId: z.string().optional(),
  serviceId: z.string().optional(),
  appointmentDate: z.coerce.date().optional(),
  time: z.string().optional(),
  type: AppointmentTypeSchema.optional(),
  reason: z.string().optional(),
  note: z.string().optional(),
  duration: z.number().int().optional(),
  endTime: z.coerce.date().optional()
});

export const DeleteAppointmentSchema = z.object({
  id: z.string()
});

export const BulkUpdateAppointmentsSchema = z.object({
  appointmentIds: z.array(z.string()),
  doctorId: z.string().optional(),
  serviceId: z.string().optional(),
  appointmentDate: z.coerce.date().optional(),
  time: z.string().optional(),
  type: AppointmentTypeSchema.optional(),
  reason: z.string().optional(),
  note: z.string().optional(),
  duration: z.number().int().optional()
});

export const CheckAvailabilitySchema = z.object({
  doctorId: z.string(),
  appointmentDate: z.coerce.date(),
  time: z.string(),
  duration: z.number().int().default(30)
});

export const GetAppointmentStatsSchema = z.object({
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  groupBy: z.enum(['day', 'week', 'month']).optional()
});
