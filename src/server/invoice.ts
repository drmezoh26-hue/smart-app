// src/server-functions/invoice.ts
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';

import { authMiddleware } from '@/lib/auth/functions';
import db from '@/lib/db';
import { syncToPowerSync } from '@/lib/powersync/sync';

import type { Invoice } from '../types/interfaces';

// Schema for invoice generation
const GenerateInvoiceSchema = z.object({
  paymentId: z.string(),
  includeDetails: z.boolean().default(true),
  format: z.enum(['PDF', 'HTML', 'JSON']).default('HTML')
});

const CreateInvoiceSchema = z.object({
  paymentId: z.string(),
  invoiceNumber: z.string().optional(),
  notes: z.string().optional(),
  terms: z.string().optional(),
  dueDate: z.date().optional(),
  taxRate: z.number().min(0).max(100).default(0),
  discountAmount: z.number().min(0).default(0)
});

const UpdateInvoiceStatusSchema = z.object({
  invoiceId: z.string(),
  status: z.enum(['DRAFT', 'SENT', 'PAID', 'OVERDUE', 'CANCELLED']),
  notes: z.string().optional()
});

// Invoice generation service
export const generateInvoice = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(GenerateInvoiceSchema)
  .handler(async ({ context, data: { paymentId, includeDetails, format } }) => {
    try {
      const userId = context.session?.user?.id;
      if (!userId) {
        return { success: false, message: 'Unauthorized', status: 401 };
      }

      // Fetch payment with all related data
      const payment = await db.payment.findUnique({
        where: { id: paymentId },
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

      // Check if invoice already exists
      let invoice = await db.invoice.findUnique({
        where: { paymentId: payment.id }
      });

      if (!invoice) {
        // Create new invoice
        invoice = await db.invoice.create({
          data: {
            invoiceNumber: generateInvoiceNumber(),
            paymentId: payment.id,
            patientId: payment.patientId,
            appointmentId: payment.appointmentId,
            issueDate: new Date(),
            dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days default
            subtotal: payment.totalAmount,
            taxRate: 0,
            taxAmount: 0,
            discountAmount: payment.discount,
            totalAmount: payment.totalAmount - payment.discount,
            amountPaid: payment.amountPaid,
            balanceDue: payment.totalAmount - payment.discount - payment.amountPaid,
            status: payment.amountPaid >= payment.totalAmount - payment.discount ? 'PAID' : 'SENT',
            currency: 'USD',
            notes: null,
            terms: null,
            createdBy: userId,
            updatedBy: userId
          },
          include: {
            patient: true,
            appointment: {
              include: {
                doctor: true
              }
            },
            payment: {
              include: {
                patientBills: {
                  include: {
                    service: true
                  }
                }
              }
            }
          }
        });
      }

      // Generate invoice based on format
      let result;
      switch (format) {
        case 'PDF':
          result = await generatePDFInvoice(invoice, includeDetails);
          break;
        case 'JSON':
          result = { data: invoice, format: 'JSON' };
          break;
        default:
          result = await generateHTMLInvoice(invoice, includeDetails);
      }

      await syncToPowerSync('invoice', invoice);

      await db.auditLog.create({
        data: {
          userId,
          modelType: 'INVOICE',
          modelId: invoice.id,
          action: 'GENERATE',
          details: `Generated invoice ${invoice.invoiceNumber} for payment ${payment.receiptNumber}`
        }
      });

      return {
        success: true,
        data: result,
        invoice,
        message: 'Invoice generated successfully',
        status: 200
      };
    } catch (error) {
      console.error('[generateInvoice]', error);
      return { success: false, error: 'Failed to generate invoice', status: 500 };
    }
  });

// Create custom invoice
export const createInvoice = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(CreateInvoiceSchema)
  .handler(async ({ context, data: input }) => {
    try {
      const userId = context.session?.user?.id;
      if (!userId) {
        return { success: false, message: 'Unauthorized', status: 401 };
      }

      const payment = await db.payment.findUnique({
        where: { id: input.paymentId },
        include: { patient: true, appointment: true }
      });

      if (!payment) {
        return { success: false, message: 'Payment not found', status: 404 };
      }

      const taxAmount = payment.totalAmount * (input.taxRate / 100);
      const subtotalWithTax = payment.totalAmount + taxAmount;
      const totalAfterDiscount = subtotalWithTax - input.discountAmount;
      const balanceDue = totalAfterDiscount - payment.amountPaid;

      const invoice = await db.invoice.create({
        data: {
          invoiceNumber: input.invoiceNumber || generateInvoiceNumber(),
          paymentId: payment.id,
          patientId: payment.patientId,
          appointmentId: payment.appointmentId,
          issueDate: new Date(),
          dueDate: input.dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          subtotal: payment.totalAmount,
          taxRate: input.taxRate,
          taxAmount: taxAmount,
          discountAmount: input.discountAmount,
          totalAmount: totalAfterDiscount,
          amountPaid: payment.amountPaid,
          balanceDue: balanceDue,
          status: balanceDue <= 0 ? 'PAID' : 'SENT',
          currency: 'USD',
          notes: input.notes,
          terms: input.terms,
          createdBy: userId,
          updatedBy: userId
        },
        include: {
          patient: true,
          appointment: {
            include: {
              doctor: true
            }
          },
          payment: {
            include: {
              patientBills: {
                include: {
                  service: true
                }
              }
            }
          }
        }
      });

      await syncToPowerSync('invoice', invoice);

      await db.auditLog.create({
        data: {
          userId,
          modelType: 'INVOICE',
          modelId: invoice.id,
          action: 'CREATE',
          details: `Created invoice ${invoice.invoiceNumber}`
        }
      });

      return {
        success: true,
        data: invoice,
        message: 'Invoice created successfully',
        status: 201
      };
    } catch (error) {
      console.error('[createInvoice]', error);
      return { success: false, error: 'Failed to create invoice', status: 500 };
    }
  });

// Update invoice status
export const updateInvoiceStatus = createServerFn({ method: 'POST' })
  .middleware([authMiddleware])
  .validator(UpdateInvoiceStatusSchema)
  .handler(async ({ context, data: input }) => {
    try {
      const userId = context.session?.user?.id;
      if (!userId) {
        return { success: false, message: 'Unauthorized', status: 401 };
      }

      const invoice = await db.invoice.update({
        where: { id: input.invoiceId },
        data: {
          status: input.status,
          notes: input.notes ? { set: input.notes } : undefined,
          updatedBy: userId,
          updatedAt: new Date()
        },
        include: {
          patient: true,
          payment: true
        }
      });

      await syncToPowerSync('invoice', invoice);

      await db.auditLog.create({
        data: {
          userId,
          modelType: 'INVOICE',
          modelId: invoice.id,
          action: 'UPDATE_STATUS',
          details: `Updated invoice ${invoice.invoiceNumber} status to ${input.status}`
        }
      });

      return {
        success: true,
        data: invoice,
        message: 'Invoice status updated successfully',
        status: 200
      };
    } catch (error) {
      console.error('[updateInvoiceStatus]', error);
      return { success: false, error: 'Failed to update invoice status', status: 500 };
    }
  });

// Get invoice by ID
export const getInvoiceById = createServerFn({ method: 'GET' })
  .validator(z.object({ id: z.string() }))
  .handler(async ({ data: { id } }) => {
    try {
      const invoice = await db.invoice.findUnique({
        where: { id },
        include: {
          patient: true,
          appointment: {
            include: {
              doctor: true,
              patient: true
            }
          },
          payment: {
            include: {
              patientBills: {
                include: {
                  service: true
                }
              }
            }
          }
        }
      });

      if (!invoice) {
        return { success: false, message: 'Invoice not found', status: 404 };
      }

      return { success: true, data: invoice, status: 200 };
    } catch (error) {
      console.error('[getInvoiceById]', error);
      return { success: false, message: 'Internal Server Error', status: 500 };
    }
  });

// Get invoices by patient
export const getInvoicesByPatient = createServerFn({ method: 'GET' })
  .validator(z.object({ patientId: z.string() }))
  .handler(async ({ data: { patientId } }) => {
    try {
      const invoices = await db.invoice.findMany({
        where: { patientId },
        include: {
          appointment: {
            include: {
              doctor: {
                select: {
                  name: true,
                  specialization: true
                }
              }
            }
          },
          payment: {
            select: {
              receiptNumber: true,
              paymentMethod: true,
              paymentDate: true
            }
          }
        },
        orderBy: { issueDate: 'desc' }
      });

      return { success: true, data: invoices, status: 200 };
    } catch (error) {
      console.error('[getInvoicesByPatient]', error);
      return { success: false, message: 'Internal Server Error', status: 500 };
    }
  });

// Helper functions
function generateInvoiceNumber(): string {
  const year = new Date().getFullYear();
  const month = String(new Date().getMonth() + 1).padStart(2, '0');
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `INV-${year}${month}-${random}`;
}

async function generateHTMLInvoice(invoice: Invoice, includeDetails: boolean): Promise<string> {
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Invoice ${invoice.invoiceNumber}</title>
      <style>
        body {
          font-family: Arial, sans-serif;
          line-height: 1.6;
          color: #333;
          margin: 0;
          padding: 20px;
        }
        .invoice-container {
          max-width: 800px;
          margin: 0 auto;
          background: white;
          border: 1px solid #e0e0e0;
          border-radius: 8px;
          padding: 30px;
        }
        .header {
          display: flex;
          justify-content: space-between;
          margin-bottom: 30px;
          padding-bottom: 20px;
          border-bottom: 2px solid #2563eb;
        }
        .company-info h1 {
          margin: 0;
          color: #2563eb;
        }
        .invoice-info {
          text-align: right;
        }
        .invoice-info p {
          margin: 5px 0;
        }
        .patient-info {
          background: #f8f9fa;
          padding: 15px;
          border-radius: 6px;
          margin-bottom: 20px;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 20px;
        }
        th, td {
          padding: 12px;
          text-align: left;
          border-bottom: 1px solid #e0e0e0;
        }
        th {
          background: #f8f9fa;
          font-weight: 600;
        }
        .totals {
          text-align: right;
          margin-top: 20px;
          padding-top: 20px;
          border-top: 1px solid #e0e0e0;
        }
        .totals p {
          margin: 5px 0;
        }
        .totals .grand-total {
          font-size: 18px;
          font-weight: bold;
          color: #2563eb;
        }
        .footer {
          margin-top: 30px;
          padding-top: 20px;
          border-top: 1px solid #e0e0e0;
          text-align: center;
          font-size: 12px;
          color: #666;
        }
        .status-badge {
          display: inline-block;
          padding: 4px 12px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
        }
        .status-paid { background: #10b981; color: white; }
        .status-sent { background: #3b82f6; color: white; }
        .status-overdue { background: #ef4444; color: white; }
        .status-draft { background: #6b7280; color: white; }
        .status-cancelled { background: #9ca3af; color: white; }
      </style>
    </head>
    <body>
      <div class="invoice-container">
        <div class="header">
          <div class="company-info">
            <h1>Medical Clinic</h1>
            <p>123 Healthcare Ave<br>Medical City, MC 12345<br>Phone: (555) 123-4567</p>
          </div>
          <div class="invoice-info">
            <h2>INVOICE</h2>
            <p><strong>Invoice #:</strong> ${invoice.invoiceNumber}</p>
            <p><strong>Issue Date:</strong> ${new Date(invoice.issueDate).toLocaleDateString()}</p>
            <p><strong>Due Date:</strong> ${new Date(invoice.dueDate).toLocaleDateString()}</p>
            <p><strong>Status:</strong> <span class="status-badge status-${invoice.status.toLowerCase()}">${invoice.status}</span></p>
          </div>
        </div>

        <div class="patient-info">
          <h3>Bill To:</h3>
          <p><strong>${invoice.patient?.firstName} ${invoice.patient?.lastName}</strong></p>
          <p>${invoice.patient?.address || 'Address not provided'}</p>
          <p>Phone: ${invoice.patient?.phone}</p>
          <p>Email: ${invoice.patient?.email}</p>
        </div>

        ${
          includeDetails
            ? `
        <table>
          <thead>
            <tr>
              <th>Description</th>
              <th>Quantity</th>
              <th>Unit Price</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            ${invoice.payment?.patientBills
              ?.map(
                bill => `
              <tr>
                <td>${bill.service?.serviceName}</td>
                <td>${bill.quantity}</td>
                <td>$${bill.unitCost.toFixed(2)}</td>
                <td>$${bill.totalCost.toFixed(2)}</td>
              </tr>
            `
              )
              .join('')}
            <tr>
              <td colspan="3" style="text-align: right;"><strong>Subtotal:</strong></td>
              <td>$${invoice.subtotal.toFixed(2)}</td>
            </tr>
            ${
              invoice.taxRate > 0
                ? `
            <tr>
              <td colspan="3" style="text-align: right;"><strong>Tax (${invoice.taxRate}%):</strong></td>
              <td>$${invoice.taxAmount.toFixed(2)}</td>
            </tr>
            `
                : ''
            }
            ${
              invoice.discountAmount > 0
                ? `
            <tr>
              <td colspan="3" style="text-align: right;"><strong>Discount:</strong></td>
              <td>-$${invoice.discountAmount.toFixed(2)}</td>
            </tr>
            `
                : ''
            }
          </tbody>
        </table>
        `
            : ''
        }

        <div class="totals">
          <p><strong>Total Amount:</strong> $${invoice.totalAmount.toFixed(2)}</p>
          <p><strong>Amount Paid:</strong> $${invoice.amountPaid.toFixed(2)}</p>
          <p class="grand-total"><strong>Balance Due:</strong> $${invoice.balanceDue.toFixed(2)}</p>
        </div>

        ${
          invoice.notes
            ? `
        <div class="notes">
          <h4>Notes:</h4>
          <p>${invoice.notes}</p>
        </div>
        `
            : ''
        }

        ${
          invoice.terms
            ? `
        <div class="terms">
          <h4>Terms & Conditions:</h4>
          <p>${invoice.terms}</p>
        </div>
        `
            : ''
        }

        <div class="footer">
          <p>Thank you for choosing our clinic. Please make payment by the due date.</p>
          <p>Payment Methods: Cash, Credit Card, Bank Transfer</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

async function generatePDFInvoice(invoice: Invoice, includeDetails: boolean): Promise<Buffer> {
  // This would use a PDF generation library like puppeteer or pdfkit
  // For now, return HTML that can be converted to PDF
  const html = await generateHTMLInvoice(invoice, includeDetails);
  return Buffer.from(html);
}
