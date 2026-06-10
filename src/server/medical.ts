import { createServerFn } from '@tanstack/react-start';
import { format } from 'date-fns';
import z from 'zod';

import { authMiddleware } from '@/lib/auth/functions';
import db, { prisma } from '@/lib/db';
import { DiagnosisSchema, PatientBillSchema } from '@/lib/schema';

import { syncToPowerSync } from '../lib/powersync/sync';
import type { Payment } from '../types/interfaces';

export const getVitalSignFn = createServerFn({ method: 'GET' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data: { id } }) => {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const data = await db.vitalSigns.findMany({
      where: {
        patientId: id,
        createdAt: {
          gte: sevenDaysAgo
        }
      },
      select: {
        createdAt: true,
        systolic: true,
        diastolic: true,
        heartRate: true
      },
      orderBy: {
        createdAt: 'asc'
      }
    });
    // 56 - 60
    const formatVitals = data?.map(record => ({
      label: format(new Date(record.createdAt), 'MMM d'),
      systolic: record.systolic,
      diastolic: record.diastolic
    }));

    const formattedData = data.map(record => {
      const heartRates = record.heartRate
        .toString()
        .split('-')
        .map(rate => Number.parseInt(rate.trim(), 10));

      return {
        label: format(new Date(record.createdAt), 'MMM d'),
        value1: heartRates[0],
        value2: heartRates[1]
      };
    });

    const totalSystolic = data?.reduce((sum, acc) => sum + acc.systolic, 0);
    const totalDiastolic = data?.reduce((sum, acc) => sum + acc.diastolic, 0);

    const totalValue1 = formattedData?.reduce((sum, acc) => sum + acc.value1, 0);
    const totalValue2 = formattedData?.reduce((sum, acc) => sum + acc.value2, 0);

    const count = data?.length;

    const averageSystolic = totalSystolic / count;
    const averageDiastolic = totalDiastolic / count;

    const averageValue1 = totalValue1 / count;
    const averageValue2 = totalValue2 / count;

    const average = `${averageSystolic.toFixed(2)}/${averageDiastolic.toFixed(2)} mg/dL`;
    const averageHeartRate = `${averageValue1.toFixed(2)}-${averageValue2.toFixed(2)} bpm`;

    return {
      data: formatVitals,
      average,
      heartRateData: formattedData,
      averageHeartRate
    };
  });

// Add Diagnosis
export const addDiagnosis = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(
    z.object({
      data: DiagnosisSchema,
      appointmentId: z.uuid()
    })
  )
  .handler(async ({ context, data: input }) => {
    try {
      const { data, appointmentId } = input;

      // Check if user is doctor or admin
      const allowedRoles = ['ADMIN', 'DOCTOR'];
      if (!allowedRoles.includes(context.session?.user.role ?? 'DOCTOR')) {
        return {
          success: false,
          error: 'Unauthorized to add diagnosis'
        };
      }

      // Find or create medical record
      let medicalRecord = await db.medicalRecords.findFirst({
        where: {
          appointmentId: appointmentId,
          doctorId: data.doctorId
        }
      });

      if (!medicalRecord) {
        medicalRecord = await db.medicalRecords.create({
          data: {
            patientId: data.patientId,
            doctorId: data.doctorId,
            appointmentId: appointmentId,
            createdBy: context.session?.user.id ?? ''
          }
        });
      }

      // Add diagnosis
      const diagnosis = await db.diagnosis.create({
        data: {
          ...data,
          medicalId: medicalRecord.id,
          createdBy: context.session?.user.id ?? ''
        }
      });

      // Sync to PowerSync
      await syncToPowerSync('diagnosis', diagnosis);

      return {
        success: true,
        data: diagnosis,
        message: 'Diagnosis added successfully'
      };
    } catch (error) {
      console.error('[addDiagnosis]', error);
      return {
        success: false,
        error: 'Failed to add diagnosis'
      };
    }
  });

// Add New Bill Item
export const addNewBill = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(PatientBillSchema)
  .handler(async ({ context, data: input }) => {
    try {
      // Check permissions
      const allowedRoles = ['ADMIN', 'DOCTOR', 'CASHIER'];
      if (!allowedRoles.includes(context.session?.user.role ?? 'DOCTOR')) {
        return {
          success: false,
          error: 'Unauthorized to add bills'
        };
      }

      let billInfo;

      // Find or create payment record
      if (!input.billId || input.billId === 'undefined') {
        if (!input.appointmentId) {
          return {
            success: false,
            error: 'Appointment ID is required to add a bill'
          };
        }

        const appointment = await db.appointment.findUnique({
          where: { id: input.appointmentId },
          include: {
            payments: true
          }
        });

        if (!appointment?.payments.length) {
          billInfo = await db.payment.create({
            data: {
              appointmentId: input.appointmentId,
              patientId: appointment?.patientId ?? '',
              billDate: new Date(),
              paymentDate: new Date(),
              discount: 0,
              amountPaid: 0,
              totalAmount: 0,
              createdBy: context.session?.user.id ?? ''
            }
          });
        } else {
          billInfo = appointment?.payments[0];
        }
      } else {
        billInfo = { id: input.billId };
      }

      // Create bill item
      const billItem = await db.patientBills.create({
        data: {
          billId: billInfo.id,
          serviceId: input.serviceId,
          serviceDate: new Date(input.serviceDate),
          quantity: Number(input.quantity),
          unitCost: Number(input.unitCost),
          totalCost: Number(input.totalCost),
          createdBy: context.session?.user.id ?? ''
        },
        include: {
          service: true
        }
      });

      // Update payment total
      await updatePaymentTotal(billInfo.id);

      // Sync to PowerSync
      await syncToPowerSync('patientBills', billItem);

      return {
        success: true,
        data: billItem,
        message: 'Bill item added successfully'
      };
    } catch (error) {
      console.error('[addNewBill]', error);
      return {
        success: false,
        error: 'Failed to add bill'
      };
    }
  });

// Helper function to update payment total
async function updatePaymentTotal(paymentId: string) {
  const billItems = await db.patientBills.findMany({
    where: { billId: paymentId }
  });

  const total = billItems.reduce((sum, item) => sum + item.totalCost, 0);

  await db.payment.update({
    where: { id: paymentId },
    data: { totalAmount: total }
  });
}

export const getBillItems = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .validator(z.object({ billId: z.string() }))
  .handler(async ({ data: { billId } }) => {
    try {
      const items = await db.patientBills.findMany({
        where: { billId },
        include: {
          service: true
        },
        orderBy: { createdAt: 'desc' }
      });
      return { success: true, data: items };
    } catch (error) {
      console.error('[getBillItems]', error);
      return {
        success: false,
        error: 'Failed to fetch bill items'
      };
    }
  });

export const getVitalSignData = createServerFn({ method: 'GET' })
  .validator((params: { id: string }) => params)
  .handler(async ({ data: { id } }) => {
    // Get last 7 days of vital signs
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const vitalSigns = await db.vitalSigns.findMany({
      where: {
        patientId: id,
        createdAt: { gte: sevenDaysAgo }
      },
      orderBy: { createdAt: 'asc' }
    });

    // Process blood pressure data
    const bloodPressureData = vitalSigns.map(vs => ({
      label: format(vs.createdAt, 'MMM dd'),
      systolic: vs.systolic || 0,
      diastolic: vs.diastolic || 0
    }));

    // Process heart rate data
    const heartRateData = vitalSigns.map(vs => ({
      label: format(vs.createdAt, 'MMM dd'),
      value1: vs.heartRate ? vs.heartRate - 5 : 0,
      value2: vs.heartRate || 0
    }));

    // Calculate averages
    const avgSystolic = vitalSigns.reduce((acc, vs) => acc + (vs.systolic || 0), 0) / vitalSigns.length;
    const avgDiastolic = vitalSigns.reduce((acc, vs) => acc + (vs.diastolic || 0), 0) / vitalSigns.length;
    const avgHeartRate = vitalSigns.reduce((acc, vs) => acc + (vs.heartRate || 0), 0) / vitalSigns.length;

    return {
      data: bloodPressureData,
      average: `${Math.round(avgSystolic)}/${Math.round(avgDiastolic)} mmHg`,
      heartRateData,
      averageHeartRate: `${Math.round(avgHeartRate)} bpm`
    };
  });

export const getDiagnosisByAppointment = createServerFn({ method: 'GET' })
  .validator((params: { appointmentId: string }) => params)
  .handler(async ({ data: { appointmentId } }) => {
    const medicalRecord = await prisma.medicalRecords.findFirst({
      where: { appointmentId: appointmentId },
      include: {
        diagnoses: {
          include: { doctor: true },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    return {
      diagnosis: medicalRecord?.diagnoses || [],
      medicalRecordId: medicalRecord?.id.toString()
    };
  });

export const getVitalSignsByAppointment = createServerFn({ method: 'GET' })
  .validator((params: { appointmentId: string }) => params)
  .handler(async ({ data: { appointmentId } }) => {
    const medicalRecord = await prisma.medicalRecords.findFirst({
      where: { appointmentId: appointmentId },
      include: {
        vitalSigns: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    return {
      vitalSigns: medicalRecord?.vitalSigns || [],
      medicalRecordId: medicalRecord?.id.toString()
    };
  });

export const generateBill = createServerFn({ method: 'POST' })
  .validator((data: Payment) => data)
  .handler(async ({ data }) => {
    try {
      const bill = await prisma.payment.create({
        data: {
          patientId: data.id,
          appointmentId: data.id,
          billDate: new Date(data.billDate),
          paymentDate: new Date(),
          discount: data.discount,
          totalAmount: data.totalAmount,
          amountPaid: 0,
          paymentMethod: 'CASH',
          status: 'UNPAID'
        }
      });
      return { success: true, data: bill, message: 'Bill generated successfully' };
    } catch (error) {
      console.error('Error generating bill:', error);
      return { success: false, message: 'Failed to generate bill' };
    }
  });
