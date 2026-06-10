// src/server/functions/payment.ts
import { createServerFn } from '@tanstack/react-start';
import z from 'zod';

import type { Prisma } from '@/generated/prisma/client';
import { authMiddleware } from '@/lib/auth/functions';
import db from '@/lib/db';
import { syncToPowerSync } from '@/lib/powersync/sync';
import { CreatePaymentSchema, UpdatePaymentSchema } from '@/lib/schema';

// Helper for generating receipt numbers
function generateReceiptNumber(): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `RCP-${timestamp}-${random}`.toUpperCase();
}

// Get payment records with pagination and search
export const getPaymentRecordsFn = createServerFn({ method: 'GET' })
  .validator(
    z.object({
      page: z.number().min(1).default(1),
      limit: z.number().min(1).max(100).default(10),
      search: z.string().optional()
    })
  )
  .handler(async ({ data: { page, limit, search } }) => {
    try {
      const PAGE_NUMBER = Number(page) <= 0 ? 1 : Number(page);
      const LIMIT = Number(limit) || 10;
      const SKIP = (PAGE_NUMBER - 1) * LIMIT;

      const where: Prisma.PaymentWhereInput = {
        OR: search
          ? [
              {
                patient: {
                  firstName: { contains: search, mode: 'insensitive' }
                }
              },
              {
                patient: {
                  lastName: { contains: search, mode: 'insensitive' }
                }
              },
              { patientId: { contains: search, mode: 'insensitive' } },
              { receiptNumber: { contains: search, mode: 'insensitive' } }
            ]
          : undefined
      };

      const [data, totalRecords] = await Promise.all([
        db.payment.findMany({
          where,
          include: {
            patient: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                phone: true,
                email: true,
                gender: true,
                colorCode: true,
                img: true
              }
            },
            appointment: {
              select: {
                id: true,
                appointmentDate: true,
                doctor: {
                  select: {
                    id: true,
                    name: true,
                    specialization: true
                  }
                }
              }
            },
            patientBills: {
              include: {
                service: true
              },
              orderBy: { createdAt: 'desc' }
            }
          },
          skip: SKIP,
          take: LIMIT,
          orderBy: { createdAt: 'desc' }
        }),
        db.payment.count({ where })
      ]);

      const totalPages = Math.ceil(totalRecords / LIMIT);

      return {
        success: true,
        data,
        totalRecords,
        totalPages,
        currentPage: PAGE_NUMBER,
        status: 200
      };
    } catch (_error) {
      console.error('[getPaymentRecordsFn]', _error);
      return { success: false, message: 'Internal Server Error', status: 500 };
    }
  });

// Get single payment by ID
export const getPaymentByIdFn = createServerFn({ method: 'GET' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data: { id } }) => {
    try {
      const payment = await db.payment.findUnique({
        where: { id },
        include: {
          patient: true,
          appointment: {
            include: {
              doctor: true,
              patient: true
            }
          },
          patientBills: {
            include: {
              service: true
            },
            orderBy: { createdAt: 'desc' }
          }
        }
      });

      if (!payment) {
        return { success: false, message: 'Payment not found', status: 404 };
      }

      return { success: true, data: payment, status: 200 };
    } catch (_error) {
      console.error('[getPaymentByIdFn]', _error);
      return { success: false, message: 'Internal Server Error', status: 500 };
    }
  });

// Get payments by patient ID
export const getPaymentsByPatient = createServerFn({ method: 'GET' })
  .validator(z.object({ patientId: z.string() }))
  .handler(async ({ data: { patientId } }) => {
    try {
      const payments = await db.payment.findMany({
        where: { patientId },
        include: {
          appointment: {
            include: {
              doctor: {
                select: {
                  id: true,
                  name: true,
                  specialization: true
                }
              }
            }
          },
          patientBills: {
            include: {
              service: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      return { success: true, data: payments, status: 200 };
    } catch (_error) {
      console.error('[getPaymentsByPatientFn]', _error);
      return { success: false, message: 'Internal Server Error', status: 500 };
    }
  });

// Get payments by appointment ID
export const getPaymentsByAppointmentFn = createServerFn({ method: 'GET' })
  .validator(z.object({ appointmentId: z.string() }))
  .handler(async ({ data: { appointmentId } }) => {
    try {
      const payments = await db.payment.findMany({
        where: { appointmentId },
        include: {
          patientBills: {
            include: {
              service: true
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      return { success: true, data: payments, status: 200 };
    } catch (_error) {
      console.error('[getPaymentsByAppointmentFn]', _error);
      return { success: false, message: 'Internal Server Error', status: 500 };
    }
  });
type UpdatePaymentInput = z.infer<typeof UpdatePaymentSchema>;

// Create a new payment
export const createPaymentFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(CreatePaymentSchema)
  .handler(async ({ context, data: input }) => {
    try {
      const userId = context.session?.user?.id;
      if (!userId) {
        return { success: false, message: 'Unauthorized', status: 401 };
      }

      const payment = await db.payment.create({
        data: {
          patientId: input.patientId,
          appointmentId: input.appointmentId,
          billDate: input.billDate,
          paymentDate: input.paymentDate,
          discount: input.discount,
          totalAmount: input.totalAmount,
          amountPaid: input.amountPaid,
          paymentMethod: input.paymentMethod,
          status: input.status,
          receiptNumber: generateReceiptNumber(),
          updatedBy: userId
        },
        include: {
          patient: {
            select: {
              firstName: true,
              lastName: true,
              phone: true,
              email: true
            }
          },
          appointment: {
            select: {
              appointmentDate: true,
              doctor: {
                select: {
                  name: true,
                  specialization: true
                }
              }
            }
          }
        }
      });

      await syncToPowerSync('payment', payment);

      await db.auditLog.create({
        data: {
          userId,
          modelType: 'PAYMENT',
          modelId: payment.id,
          action: 'CREATE',
          details: `Created payment for patient ${input.patientId} with receipt ${payment.receiptNumber}`
        }
      });

      return {
        success: true,
        data: payment,
        message: 'Payment created successfully',
        status: 201
      };
    } catch (error) {
      console.error('[createPaymentFn]', error);
      return { success: false, error: 'Failed to create payment', status: 500 };
    }
  });

// Update payment status and amount
export const updatePaymentFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(UpdatePaymentSchema)
  .handler(async ({ context, data: input }) => {
    try {
      const userId = context.session?.user?.id;
      if (!userId) {
        return { success: false, message: 'Unauthorized', status: 401 };
      }

      const existingPayment = await db.payment.findUnique({
        where: { id: input.id }
      });

      if (!existingPayment) {
        return { success: false, message: 'Payment not found', status: 404 };
      }

      const updateData: UpdatePaymentInput = { id: input.id, updatedBy: userId };

      if (input.amountPaid !== undefined) updateData.amountPaid = input.amountPaid;
      if (input.paymentDate !== undefined) updateData.paymentDate = input.paymentDate;
      if (input.paymentMethod !== undefined) updateData.paymentMethod = input.paymentMethod;
      if (input.discount !== undefined) updateData.discount = input.discount;

      // Auto-update status based on amount paid if not explicitly set
      if (input.status !== undefined) {
        updateData.status = input.status;
      } else if (input.amountPaid !== undefined) {
        const newAmountPaid = input.amountPaid;
        const totalAmount = existingPayment.totalAmount;
        const discount = input.discount ?? existingPayment.discount;
        const payable = totalAmount - discount;

        if (newAmountPaid >= payable) {
          updateData.status = 'PAID';
        } else if (newAmountPaid > 0) {
          updateData.status = 'PART';
        } else {
          updateData.status = 'UNPAID';
        }
      }

      const payment = await db.payment.update({
        where: { id: input.id },
        data: updateData,
        include: {
          patient: {
            select: {
              firstName: true,
              lastName: true
            }
          }
        }
      });

      await syncToPowerSync('payment', payment);

      await db.auditLog.create({
        data: {
          userId,
          modelType: 'PAYMENT',
          modelId: payment.id,
          action: 'UPDATE',
          details: `Updated payment for patient ${payment.patientId}`
        }
      });

      return {
        success: true,
        data: payment,
        message: 'Payment updated successfully',
        status: 200
      };
    } catch (error) {
      console.error('[updatePaymentFn]', error);
      return { success: false, error: 'Failed to update payment', status: 500 };
    }
  });

// Delete payment (soft delete with audit)
export const deletePaymentFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(z.object({ id: z.string(), hardDelete: z.boolean().default(false) }))
  .handler(async ({ context, data: { id, hardDelete } }) => {
    try {
      const userId = context.session?.user?.id;
      if (!userId) {
        return { success: false, message: 'Unauthorized', status: 401 };
      }

      const existingPayment = await db.payment.findUnique({
        where: { id },
        include: { patientBills: true }
      });

      if (!existingPayment) {
        return { success: false, message: 'Payment not found', status: 404 };
      }

      if (hardDelete) {
        // Hard delete - remove all associated bills first
        await db.patientBills.deleteMany({ where: { billId: id } });
      } else {
      }

      await syncToPowerSync('payment', { ...existingPayment, deleted: !hardDelete });

      await db.auditLog.create({
        data: {
          userId,
          modelType: 'PAYMENT',
          modelId: id,
          action: hardDelete ? 'DELETE' : 'VOID',
          details: hardDelete
            ? `Permanently deleted payment with receipt ${existingPayment.receiptNumber}`
            : `Voided payment with receipt ${existingPayment.receiptNumber}`
        }
      });

      return {
        success: true,
        message: hardDelete ? 'Payment deleted successfully' : 'Payment voided successfully',
        status: 200
      };
    } catch (error) {
      console.error('[deletePaymentFn]', error);
      return { success: false, error: 'Failed to delete payment', status: 500 };
    }
  });

// Create a patient bill item
export const createPatientBillFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(
    z.object({
      billId: z.string(),
      serviceId: z.string(),
      serviceDate: z.coerce.date(),
      quantity: z.number().min(1),
      unitCost: z.number().min(0),
      totalCost: z.number().min(0)
    })
  )
  .handler(async ({ context, data: input }) => {
    try {
      const userId = context.session?.user?.id;
      if (!userId) {
        return { success: false, message: 'Unauthorized', status: 401 };
      }

      const billItem = await db.patientBills.create({
        data: {
          billId: input.billId,
          serviceId: input.serviceId,
          serviceDate: input.serviceDate,
          quantity: input.quantity,
          unitCost: input.unitCost,
          totalCost: input.totalCost,
          createdBy: userId
        },
        include: {
          service: true,
          payment: {
            include: {
              patient: {
                select: {
                  firstName: true,
                  lastName: true
                }
              }
            }
          }
        }
      });

      // Update the main payment total
      const allBills = await db.patientBills.findMany({
        where: { billId: input.billId }
      });
      const newTotal = allBills.reduce((sum, item) => sum + item.totalCost, 0);
      const payment = await db.payment.findUnique({
        where: { id: input.billId }
      });

      if (payment) {
        const discount = payment.discount;
        const payable = newTotal - discount;
        const newStatus = payment.amountPaid >= payable ? 'PAID' : payment.amountPaid > 0 ? 'PART' : 'UNPAID';

        await db.payment.update({
          where: { id: input.billId },
          data: {
            totalAmount: newTotal,
            status: newStatus,
            updatedBy: userId
          }
        });
      }

      await syncToPowerSync('patientBills', billItem);

      await db.auditLog.create({
        data: {
          userId,
          modelType: 'PATIENTBILLS',
          modelId: billItem.id,
          action: 'CREATE',
          details: `Added bill item for service ${billItem.service?.serviceName} to payment ${input.billId}`
        }
      });

      return {
        success: true,
        data: billItem,
        message: 'Bill item added successfully',
        status: 201
      };
    } catch (error) {
      console.error('[createPatientBillFn]', error);
      return { success: false, error: 'Failed to add bill item', status: 500 };
    }
  });

// Delete a patient bill item
export const deletePatientBillFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(z.object({ id: z.string(), billId: z.string() }))
  .handler(async ({ context, data: { id, billId } }) => {
    try {
      const userId = context.session?.user?.id;
      if (!userId) {
        return { success: false, message: 'Unauthorized', status: 401 };
      }

      const billItem = await db.patientBills.delete({
        where: { id },
        include: { service: true }
      });

      // Recalculate payment total
      const remainingBills = await db.patientBills.findMany({
        where: { billId }
      });
      const newTotal = remainingBills.reduce((sum, item) => sum + item.totalCost, 0);
      const payment = await db.payment.findUnique({ where: { id: billId } });

      if (payment) {
        const discount = payment.discount;
        const payable = newTotal - discount;
        const newStatus = payment.amountPaid >= payable ? 'PAID' : payment.amountPaid > 0 ? 'PART' : 'UNPAID';

        await db.payment.update({
          where: { id: billId },
          data: {
            totalAmount: newTotal,
            status: newStatus,
            updatedBy: userId
          }
        });
      }

      await syncToPowerSync('patientBills', { ...billItem, deleted: true });

      await db.auditLog.create({
        data: {
          userId,
          modelType: 'PATIENTBILLS',
          modelId: id,
          action: 'DELETE',
          details: `Removed bill item for service ${billItem.service?.serviceName} from payment ${billId}`
        }
      });

      return {
        success: true,
        message: 'Bill item removed successfully',
        status: 200
      };
    } catch (error) {
      console.error('[deletePatientBillFn]', error);
      return { success: false, error: 'Failed to delete bill item', status: 500 };
    }
  });

// Process payment (mark as paid with full amount)
export const processPaymentFn = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(
    z.object({
      paymentId: z.string(),
      amountPaid: z.number().optional(),
      paymentDate: z.coerce.date().optional(),
      paymentMethod: z.enum(['CASH', 'CARD']).optional()
    })
  )
  .handler(async ({ context, data: input }) => {
    try {
      const userId = context.session?.user?.id;
      if (!userId) {
        return { success: false, message: 'Unauthorized', status: 401 };
      }

      const payment = await db.payment.findUnique({
        where: { id: input.paymentId },
        include: { patientBills: true }
      });

      if (!payment) {
        return { success: false, message: 'Payment not found', status: 404 };
      }

      const payable = payment.totalAmount - payment.discount;
      const amountToPay = input.amountPaid ?? payable;
      const newAmountPaid = payment.amountPaid + amountToPay;
      const newStatus = newAmountPaid >= payable ? 'PAID' : 'PART';

      const updatedPayment = await db.payment.update({
        where: { id: input.paymentId },
        data: {
          amountPaid: newAmountPaid,
          paymentDate: input.paymentDate ?? new Date(),
          paymentMethod: input.paymentMethod ?? payment.paymentMethod,
          status: newStatus,
          updatedBy: userId
        },
        include: {
          patient: {
            select: {
              firstName: true,
              lastName: true,
              phone: true,
              email: true
            }
          }
        }
      });

      await syncToPowerSync('payment', updatedPayment);

      await db.auditLog.create({
        data: {
          userId,
          modelType: 'PAYMENT',
          modelId: payment.id,
          action: 'PROCESS',
          details: `Processed payment of ${amountToPay} for receipt ${payment.receiptNumber}. New status: ${newStatus}`
        }
      });

      return {
        success: true,
        data: updatedPayment,
        message: `Payment processed successfully. Status: ${newStatus}`,
        status: 200
      };
    } catch (error) {
      console.error('[processPaymentFn]', error);
      return { success: false, error: 'Failed to process payment', status: 500 };
    }
  });

// Get payment summary statistics
export const getPaymentSummaryFn = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(async () => {
    try {
      const [totalRevenue, pendingPayments, partialPayments, paidPayments, monthlyRevenue] = await Promise.all([
        db.payment.aggregate({
          _sum: { amountPaid: true },
          where: { status: 'PAID' }
        }),
        db.payment.count({ where: { status: 'UNPAID' } }),
        db.payment.count({ where: { status: 'PART' } }),
        db.payment.count({ where: { status: 'PAID' } }),
        db.payment.findMany({
          where: {
            paymentDate: {
              gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
              lt: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0)
            }
          },
          select: { amountPaid: true }
        })
      ]);

      const monthlyTotal = monthlyRevenue.reduce((sum, p) => sum + p.amountPaid, 0);

      return {
        success: true,
        data: {
          totalRevenue: totalRevenue._sum.amountPaid ?? 0,
          pendingCount: pendingPayments,
          partialCount: partialPayments,
          paidCount: paidPayments,
          monthlyRevenue: monthlyTotal
        },
        status: 200
      };
    } catch (error) {
      console.error('[getPaymentSummaryFn]', error);
      return { success: false, message: 'Internal Server Error', status: 500 };
    }
  });
