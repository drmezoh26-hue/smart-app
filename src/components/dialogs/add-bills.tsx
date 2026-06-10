import { usePowerSync } from '@powersync/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSelector } from '@tanstack/react-store';
import { format } from 'date-fns';
import {
  Banknote,
  Calendar as CalendarIcon,
  CreditCard,
  DollarSign,
  FileText,
  Landmark,
  Printer,
  Receipt,
  Smartphone,
  User,
  Wallet
} from 'lucide-react';
import * as React from 'react';
import { toast } from 'sonner';
import * as z from 'zod';

import { cn } from '#/lib/utils';
import { listAppointments, listPatients } from '#/server/appointment';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { useAppForm, useFormFields } from '@/components/ui/tanstack-form';

import { generateId } from '../../lib/id';
import { PaymentSchema } from '../../lib/schema';
import { createPaymentFn } from '../../server/payments';
import type { Appointment, Payment } from '../../types/interfaces';

// Payment Form Schema
const paymentFormSchema = PaymentSchema.pick({
  id: true,
  patientId: true,
  appointmentId: true,
  billDate: true,
  paymentDate: true,
  status: true,
  discount: true,
  totalAmount: true,
  receiptNumber: true,
  amountPaid: true,
  paymentMethod: true
}).extend({
  insurance: z.string().optional(),
  insuranceId: z.string().optional(),
  notes: z.string().optional()
});

type PaymentFormValues = z.infer<typeof paymentFormSchema>;

// Payment methods with icons
const paymentMethods = [
  { value: 'CASH', label: 'Cash', icon: Banknote },
  { value: 'CARD', label: 'Card', icon: CreditCard },
  { value: 'INSURANCE', label: 'Insurance', icon: Wallet },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer', icon: Landmark },
  { value: 'MOBILE_MONEY', label: 'Mobile Money', icon: Smartphone }
];

// Receipt methods

type PaymentFormProps = {
  initialData?: Partial<PaymentFormValues>;
  appointmentId?: string;
  patientId?: string;
  onCancel?: () => void;
  onSuccess?: () => void;
  readOnly?: boolean;
};

export function PaymentForm({
  initialData,
  appointmentId,
  patientId: presetPatientId,
  onSuccess,
  onCancel,
  readOnly = false
}: PaymentFormProps) {
  const powerSync = usePowerSync();
  const queryClient = useQueryClient();
  const [selectedAppointment, setSelectedAppointment] = React.useState<{
    id: string;
    patientId: string;
    appointmentDate: string | Date;
    amount: number;
  } | null>(null);

  // Fetch patients for dropdown
  const { data: patientsData, isLoading: patientsLoading } = useQuery({
    queryKey: ['patients', { search: '', page: 1, pageSize: 50 }],
    queryFn: () => listPatients({ data: { search: '', page: 1, pageSize: 50 } }),
    select: res => res.data || [],
    enabled: !presetPatientId
  });

  // Fetch appointments for a patient
  const { data: appointmentsData, isLoading: appointmentsLoading } = useQuery({
    queryKey: ['appointments', { patientId: presetPatientId, status: 'COMPLETED' }],
    queryFn: () =>
      listAppointments({
        data: { page: 1, limit: 50, patientId: presetPatientId, status: 'COMPLETED' }
      }),
    select: res => res.data || [],
    enabled: !!presetPatientId
  });

  // Create payment mutation
  const { mutate: createPayment, isPending: isCreatePending } = useMutation({
    mutationFn: (data: Payment) => createPaymentFn({ data }),
    onSuccess: async response => {
      toast.success('Payment recorded successfully');

      // Sync to PowerSync
      if (powerSync && response.success && response.data) {
        try {
          await powerSync.execute(
            `INSERT INTO payments (
              id, patientId, appointmentId, billDate, paymentDate,
              discount, totalAmount, amountPaid, paymentMethod,
              status, receiptNumber,
              createdAt, updatedAt
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              response.data.id,
              response.data.patientId,
              response.data.appointmentId,
              response.data.amountPaid,
              response.data.paymentMethod,
              response.data.status,
              new Date(response.data.paymentDate).getTime(),
              response.data.receiptNumber?.toString() || null,
              Date.now(),
              Date.now()
            ]
          );

          if (response.data.appointmentId) {
            await powerSync.execute(
              `UPDATE appointments
               SET status = ?, updatedAt = ?
               WHERE id = ?`,
              ['COMPLETED', Date.now(), response.data.appointmentId]
            );
          }
        } catch (err) {
          console.error('PowerSync error:', err);
        }
      }

      queryClient.invalidateQueries({ queryKey: ['billing'] });
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      onSuccess?.();
    },
    onError: (error: Error) => {
      console.error(error);
      toast.error(error.message || 'Failed to process payment');
    }
  });

  // Generate receipt mutation
  const { mutate: _generateReceipt, isPending: isReceiptPending } = useMutation({
    mutationFn: async (paymentId: string) => {
      const response = await fetch(`/api/payments/${paymentId}/receipt`, {
        method: 'POST'
      });
      if (!response.ok) throw new Error('Failed to generate receipt');
      return response.json();
    },
    onSuccess: data => {
      toast.success('Receipt generated');
      if (data.url) {
        window.open(data.url, '_blank');
      }
    },
    onError: () => {
      toast.error('Failed to generate receipt');
    }
  });

  const [activePatientId, setActivePatientId] = React.useState<string>(initialData?.patientId ?? presetPatientId ?? '');

  // Stable default receipt number
  const defaultReceiptNumber = React.useMemo(() => crypto.randomUUID(), []);

  const form = useAppForm({
    defaultValues: {
      id: generateId(),
      patientId: initialData?.patientId ?? presetPatientId ?? '',
      appointmentId: initialData?.appointmentId ?? appointmentId ?? '',
      billDate: new Date(),
      paymentDate: initialData?.paymentDate ?? new Date(),
      discount: initialData?.discount ?? 0,
      totalAmount: initialData?.totalAmount ?? 0,
      amountPaid: initialData?.amountPaid ?? 0,
      paymentMethod: initialData?.paymentMethod ?? 'CASH',
      status: initialData?.status ?? 'UNPAID',
      receiptNumber: initialData?.receiptNumber ?? defaultReceiptNumber.slice(0, 8).toUpperCase()
    } satisfies PaymentFormValues,
    validators: {},
    onSubmit: async ({ value }) => {
      // Calculate final amount after discount
      const finalAmount = Number(value.totalAmount) * (1 - Number(value.discount) / 100);
      if (value.patientId !== activePatientId) {
        setActivePatientId(value.patientId);
      }

      createPayment({
        ...value,
        amountPaid: finalAmount,
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }
  });

  const formValues = useSelector(form.store, s => s.values);

  // Sync local state for queries when form value changes
  React.useEffect(() => {
    if (formValues.patientId !== activePatientId) {
      setActivePatientId(formValues.patientId);
    }
  }, [formValues.patientId, activePatientId]);

  // Auto-fill amount when appointment is selected
  React.useEffect(() => {
    if (formValues.appointmentId && appointmentsData && Array.isArray(appointmentsData)) {
      const appointment = (appointmentsData as Appointment[]).find(
        (a: { id: string }) => a.id === formValues.appointmentId
      );
      if (appointment && Number(appointment.price) !== Number(formValues.amountPaid)) {
        form.setFieldValue('amountPaid', appointment.price ?? 0);
        form.setFieldValue('totalAmount', appointment.price ?? 0);
        setSelectedAppointment({
          id: appointment.id,
          patientId: appointment.patientId,
          appointmentDate: appointment.appointmentDate,
          amount: appointment.price ?? 0
        });
      }
    }
  }, [formValues.appointmentId, appointmentsData, form, formValues.amountPaid]);

  const { FormSelectField, FormTextField, FormTextareaField } = useFormFields<PaymentFormValues>();

  const patients = patientsData ?? [];

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const finalAmount = Number(formValues.totalAmount) * (1 - Number(formValues.discount || 0) / 100);

  return (
    <Card className='mx-auto w-full max-w-4xl'>
      <CardHeader>
        <CardTitle className='flex items-center gap-2 font-bold text-2xl'>
          <Receipt className='h-6 w-6' />
          {initialData?.receiptNumber ? 'Edit Payment' : 'Process Payment'}
        </CardTitle>
        <p className='text-muted-foreground'>Record payment and generate receipt for patient</p>
      </CardHeader>
      <CardContent>
        <form.AppForm>
          <form.Form className='space-y-6'>
            {/* Patient & Appointment Selection */}
            <div className='space-y-4'>
              <h3 className='flex items-center gap-2 font-semibold text-lg'>
                <User className='h-5 w-5' />
                Payment Information
              </h3>
              <Separator />
              <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                {presetPatientId ? (
                  <FormTextField
                    label='Patient ID'
                    name='patientId'
                    type='text'
                  />
                ) : (
                  <FormSelectField
                    label='Patient'
                    name='patientId'
                    options={patients.map((p: { id: string; firstName: string; lastName: string }) => ({
                      value: p.id,
                      label: `${p.firstName} ${p.lastName}`
                    }))}
                    placeholder={patientsLoading ? 'Loading...' : 'Select patient'}
                    required
                    validators={{
                      onBlur: z.string().min(1, 'Please select a patient')
                    }}
                  />
                )}

                <FormSelectField
                  disabled={readOnly || !formValues.patientId}
                  label='Appointment (Optional)'
                  name='appointmentId'
                  options={
                    (appointmentsData as Appointment[])?.map(a => ({
                      value: a.id,
                      label: `${format(new Date(a.appointmentDate), 'MMM dd, yyyy')} - ${formatCurrency(Number(a.price) || 0)}`
                    })) ?? []
                  }
                  placeholder={
                    appointmentsLoading
                      ? 'Loading appointments...'
                      : !formValues.patientId
                        ? 'Select patient first'
                        : 'Select appointment (optional)'
                  }
                />
              </div>

              {selectedAppointment && (
                <div className='rounded-lg bg-muted p-3'>
                  <div className='flex flex-wrap justify-between gap-2'>
                    <div>
                      <span className='font-medium text-sm'>Selected Appointment:</span>
                      <p className='text-muted-foreground text-sm'>
                        {format(new Date(selectedAppointment.appointmentDate), 'PPP')}
                      </p>
                    </div>
                    <div>
                      <span className='font-medium text-sm'>Appointment Amount:</span>
                      <p className='font-semibold'>{formatCurrency(selectedAppointment.amount)}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Payment Details */}
            <div className='space-y-4'>
              <h3 className='flex items-center gap-2 font-semibold text-lg'>
                <DollarSign className='h-5 w-5' />
                Payment Details
              </h3>
              <Separator />
              <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                <FormTextField
                  disabled={readOnly}
                  label='Total Amount'
                  min={0.01}
                  name='totalAmount'
                  placeholder='0.00'
                  required={true}
                  step={0.01}
                  type='number'
                  validators={{
                    onBlur: z.number().min(0.01, 'Amount must be greater than 0')
                  }}
                />

                <FormTextField
                  disabled={readOnly}
                  label='Amount Paid'
                  min={0}
                  name='amountPaid'
                  placeholder='0.00'
                  required={true}
                  step={0.01}
                  type='number'
                />

                <FormTextField
                  disabled={readOnly}
                  label='Discount (%)'
                  max={100}
                  min={0}
                  name='discount'
                  placeholder='0'
                  step={1}
                  type='number'
                />

                <FormSelectField
                  disabled={readOnly}
                  label='Payment Method'
                  name='paymentMethod'
                  options={paymentMethods.map(m => ({
                    value: m.value,
                    label: m.label
                  }))}
                  placeholder='Select payment method'
                  required
                />

                <div className='space-y-2'>
                  <Label>Payment Date *</Label>
                  <form.AppField name='paymentDate'>
                    {field => (
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            className={cn(
                              'w-full justify-start text-left font-normal',
                              !field.state.value && 'text-muted-foreground'
                            )}
                            disabled={readOnly}
                            variant='outline'
                          >
                            <CalendarIcon className='mr-2 h-4 w-4' />
                            {field.state.value ? format(field.state.value, 'PPP') : 'Select date'}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className='w-auto p-0'>
                          <Calendar
                            mode='single'
                            onSelect={date => date && field.handleChange(date)}
                            selected={field.state.value}
                          />
                        </PopoverContent>
                      </Popover>
                    )}
                  </form.AppField>
                </div>

                <FormTextField
                  disabled={readOnly}
                  label='Receipt Number'
                  name='receiptNumber'
                  placeholder='INV-0001'
                />

                <FormSelectField
                  disabled={readOnly}
                  label='Payment Status'
                  name='status'
                  options={[
                    { value: 'PAID', label: 'Paid' },
                    { value: 'PARTIAL', label: 'Partial' },
                    { value: 'PENDING', label: 'Pending' },
                    { value: 'REFUNDED', label: 'Refunded' }
                  ]}
                />
              </div>

              {/* Amount Summary */}
              <div className='rounded-lg bg-muted p-4'>
                <div className='space-y-2'>
                  <div className='flex justify-between'>
                    <span className='text-muted-foreground'>Subtotal:</span>
                    <span>{formatCurrency(Number(formValues.totalAmount))}</span>
                  </div>
                  {formValues.discount > 0 && (
                    <div className='flex justify-between text-green-600'>
                      <span>Discount ({formValues.discount}%):</span>
                      <span>-{formatCurrency(formValues.totalAmount * (formValues.discount / 100))}</span>
                    </div>
                  )}
                  <Separator />
                  <div className='flex justify-between font-bold text-lg'>
                    <span>Total:</span>
                    <span>{formatCurrency(finalAmount)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Insurance Information (conditional) */}
            {formValues.paymentMethod === 'CASH' && (
              <div className='space-y-4'>
                <h3 className='flex items-center gap-2 font-semibold text-lg'>
                  <Wallet className='h-5 w-5' />
                  Insurance Information
                </h3>
                <Separator />
                <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                  <FormTextField
                    disabled={readOnly}
                    label='Insurance Provider'
                    name='insurance'
                    placeholder='e.g., Blue Cross, Medicare'
                  />
                  <FormTextField
                    disabled={readOnly}
                    label='Insurance ID / Policy Number'
                    name='insuranceId'
                    placeholder='Policy number'
                  />
                </div>
              </div>
            )}

            {/* Receipt Settings */}
            <div className='space-y-4'>
              <h3 className='flex items-center gap-2 font-semibold text-lg'>
                <Printer className='h-5 w-5' />
                Receipt Settings
              </h3>
              <Separator />
            </div>

            {/* Notes */}
            <div className='space-y-4'>
              <h3 className='flex items-center gap-2 font-semibold text-lg'>
                <FileText className='h-5 w-5' />
                Additional Notes
              </h3>
              <Separator />
              <FormTextareaField
                disabled={readOnly}
                label='Notes'
                name='notes'
                placeholder='Any additional notes about this payment...'
                rows={3}
              />
            </div>

            {/* Status Display */}
            {initialData?.status && (
              <div className='flex items-center gap-2 rounded-lg bg-muted p-3'>
                <span className='font-medium text-sm'>Payment Status:</span>
                <Badge
                  className={cn(
                    initialData.status === 'PAID' && 'bg-green-500',
                    initialData.status === 'PART' && 'bg-yellow-500',
                    initialData.status === 'UNPAID' && 'bg-blue-500'
                  )}
                >
                  {initialData.status}
                </Badge>
              </div>
            )}

            {/* Actions */}
            <Separator />
            <div className='flex justify-end gap-4'>
              {onCancel && (
                <Button
                  disabled={isCreatePending || isReceiptPending}
                  onClick={onCancel}
                  type='button'
                  variant='outline'
                >
                  Cancel
                </Button>
              )}
              {!readOnly && (
                <form.SubmitButton
                  className='min-w-30'
                  disabled={isCreatePending}
                >
                  {isCreatePending ? 'Processing...' : 'Process Payment'}
                </form.SubmitButton>
              )}
            </div>
          </form.Form>
        </form.AppForm>
      </CardContent>
    </Card>
  );
}

export const AddBills = ({
  patientId,
  appointmentId,
  amount,
  onSuccess
}: {
  patientId: string;
  appointmentId?: string;
  amount?: number;
  onSuccess?: () => void;
}) => {
  const [open, setOpen] = React.useState(false);

  return (
    <Dialog
      onOpenChange={setOpen}
      open={open}
    >
      <DialogTrigger asChild>
        <Button
          size='sm'
          variant='outline'
        >
          <Receipt className='mr-2 h-4 w-4' />
          Add Bill
        </Button>
      </DialogTrigger>
      <DialogContent className='max-h-[90vh] max-w-4xl overflow-y-auto'>
        <PaymentForm
          appointmentId={appointmentId}
          initialData={amount ? { amountPaid: amount } : {}}
          onCancel={() => setOpen(false)}
          onSuccess={() => {
            setOpen(false);
            onSuccess?.();
          }}
          patientId={patientId}
        />
      </DialogContent>
    </Dialog>
  );
};

// Quick payment form for checkout
type QuickPaymentFormProps = {
  amount: number;
  patientId: string;
  appointmentId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
};

export function QuickPaymentForm({ amount, patientId, appointmentId, onSuccess, onCancel }: QuickPaymentFormProps) {
  return (
    <PaymentForm
      initialData={{ amountPaid: amount, patientId, appointmentId }}
      onCancel={onCancel}
      onSuccess={onSuccess}
    />
  );
}

// Invoice Form
const invoiceFormSchema = z.object({
  patientId: z.string().min(1, 'Please select a patient'),
  appointmentIds: z.array(z.string()).min(1, 'Select at least one appointment'),
  invoiceDate: z.date(),
  dueDate: z.date(),
  notes: z.string().optional(),
  applyDiscount: z.boolean().default(false),
  discountPercentage: z.number().min(0).max(100).default(0),
  discountAmount: z.number().min(0).default(0),
  taxRate: z.number().min(0).max(100).default(0),
  sendToPatient: z.boolean().default(true)
});

type InvoiceFormValues = z.infer<typeof invoiceFormSchema>;

type InvoiceFormProps = {
  patientId?: string;
  onCancel?: () => void;
  onSuccess?: () => void;
};

export function InvoiceForm({ patientId: presetPatientId, onSuccess, onCancel }: InvoiceFormProps) {
  const queryClient = useQueryClient();

  // Fetch patient
  const { data: patientData, isLoading: patientLoading } = useQuery({
    queryKey: ['patient', presetPatientId],
    queryFn: async () => {
      const res = await listPatients({ data: { search: presetPatientId ?? '', page: 1, pageSize: 1 } });
      return res.data?.[0];
    },
    enabled: !!presetPatientId
  });

  // Fetch unpaid appointments for patient
  const { data: appointmentsData, isLoading: appointmentsLoading } = useQuery({
    queryKey: ['appointments', { patientId: presetPatientId, status: 'COMPLETED' }],
    queryFn: () =>
      listAppointments({
        data: { page: 1, limit: 100, patientId: presetPatientId ?? '', status: 'COMPLETED' }
      }),
    select: res => res.data || [],
    enabled: !!presetPatientId
  });

  // Create invoice mutation
  const { mutate: _createInvoice, isPending } = useMutation({
    mutationFn: async (data: {
      patientId: string;
      appointmentId: string;
      dueDate: Date;
      notes?: string;
      items: { serviceId: string; description: string; quantity: number; unitPrice: number }[];
    }) => {
      // orpc was likely a backend client; replacing with a placeholder
      console.log('Creating invoice with data:', data);
      throw new Error('Invoice creation logic not fully implemented');
    },
    onSuccess: () => {
      toast.success('Invoice created successfully');
      queryClient.invalidateQueries({ queryKey: ['billing'] });
      onSuccess?.();
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create invoice');
    }
  });

  const form = useAppForm({
    defaultValues: {
      patientId: presetPatientId ?? '',
      appointmentIds: [] as string[],
      invoiceDate: new Date(),
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      notes: '',
      applyDiscount: false,
      discountPercentage: 0,
      discountAmount: 0,
      taxRate: 0,
      sendToPatient: true
    } satisfies InvoiceFormValues,
    validators: {},
    onSubmit: async ({ value }) => {
      _createInvoice({
        patientId: value.patientId,
        appointmentId: value.appointmentIds[0] || '',
        dueDate: value.dueDate,
        notes: value.notes,
        items: selectedAppointments.map(a => ({
          serviceId: 'GENERAL', // Default or derived service ID
          description: `Appointment on ${format(new Date(a.appointmentDate), 'PPP')}`,
          quantity: 1,
          unitPrice: a.price ?? 0
        }))
      });
    }
  });

  const formValues = useSelector(form.store, s => s.values);

  // Calculate totals
  const selectedAppointments =
    (appointmentsData as Appointment[])?.filter(a => formValues.appointmentIds.includes(a.id)) ?? [];

  const subtotal = selectedAppointments.reduce((sum, a) => sum + (Number(a.price) || 0), 0);

  const discountValue = formValues.applyDiscount
    ? formValues.discountAmount > 0
      ? formValues.discountAmount
      : subtotal * (formValues.discountPercentage / 100)
    : 0;

  const taxAmount = (subtotal - discountValue) * (formValues.taxRate / 100);
  const total = subtotal - discountValue + taxAmount;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const { FormSelectField, FormTextareaField, FormSwitchField, FormTextField } = useFormFields<InvoiceFormValues>();

  return (
    <Card className='mx-auto w-full max-w-4xl'>
      <CardHeader>
        <CardTitle className='flex items-center gap-2 font-bold text-2xl'>
          <FileText className='h-6 w-6' />
          Create Invoice
        </CardTitle>
        <p className='text-muted-foreground'>Generate an invoice for patient appointments</p>
      </CardHeader>
      <CardContent>
        <form.AppForm>
          <form.Form className='space-y-6'>
            {/* Patient Information */}
            <div className='space-y-4'>
              <h3 className='flex items-center gap-2 font-semibold text-lg'>
                <User className='h-5 w-5' />
                Patient Information
              </h3>
              <Separator />
              {patientLoading ? (
                <div>Loading patient information...</div>
              ) : patientData ? (
                <div className='rounded-lg bg-muted p-4'>
                  <div className='grid grid-cols-2 gap-4'>
                    <div>
                      <div className='font-medium text-sm'>Patient Name</div>
                      <div>
                        {patientData.firstName} {patientData.lastName}
                      </div>
                    </div>
                    <div>
                      <div className='font-medium text-sm'>Email</div>
                      <div>{patientData.email || 'Not provided'}</div>
                    </div>
                    <div>
                      <div className='font-medium text-sm'>Phone</div>
                      <div>{patientData.phone || 'Not provided'}</div>
                    </div>
                  </div>
                </div>
              ) : (
                <FormSelectField
                  label='Patient'
                  name='patientId'
                  options={[]}
                  placeholder='Select patient'
                  required
                />
              )}
            </div>

            {/* Invoice Details */}
            <div className='space-y-4'>
              <h3 className='flex items-center gap-2 font-semibold text-lg'>
                <CalendarIcon className='h-5 w-5' />
                Invoice Details
              </h3>
              <Separator />
              <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                <div className='space-y-2'>
                  <Label>Invoice Date *</Label>
                  <form.AppField name='invoiceDate'>
                    {field => (
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            className={cn(
                              'w-full justify-start text-left font-normal',
                              !field.state.value && 'text-muted-foreground'
                            )}
                            variant='outline'
                          >
                            <CalendarIcon className='mr-2 h-4 w-4' />
                            {field.state.value ? format(field.state.value, 'PPP') : 'Select date'}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className='w-auto p-0'>
                          <Calendar
                            mode='single'
                            onSelect={date => date && field.handleChange(date)}
                            selected={field.state.value}
                          />
                        </PopoverContent>
                      </Popover>
                    )}
                  </form.AppField>
                </div>

                <div className='space-y-2'>
                  <Label>Due Date *</Label>
                  <form.AppField name='dueDate'>
                    {field => (
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            className={cn(
                              'w-full justify-start text-left font-normal',
                              !field.state.value && 'text-muted-foreground'
                            )}
                            variant='outline'
                          >
                            <CalendarIcon className='mr-2 h-4 w-4' />
                            {field.state.value ? format(field.state.value, 'PPP') : 'Select date'}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className='w-auto p-0'>
                          <Calendar
                            disabled={date => date < new Date()}
                            mode='single'
                            onSelect={date => date && field.handleChange(date)}
                            selected={field.state.value}
                          />
                        </PopoverContent>
                      </Popover>
                    )}
                  </form.AppField>
                </div>
              </div>
            </div>

            {/* Appointments Selection */}
            <div className='space-y-4'>
              <h3 className='flex items-center gap-2 font-semibold text-lg'>
                <Receipt className='h-5 w-5' />
                Appointments to Invoice
              </h3>
              <Separator />

              {appointmentsLoading ? (
                <div>Loading appointments...</div>
              ) : (
                <form.AppField name='appointmentIds'>
                  {field => {
                    const selectedIds = field.state.value || [];
                    const appointments = appointmentsData ?? [];

                    if (!appointments || appointments.length === 0) {
                      return (
                        <div className='py-8 text-center text-muted-foreground'>
                          <Receipt className='mx-auto mb-2 h-12 w-12 opacity-50' />
                          <p>No unpaid appointments found for this patient</p>
                        </div>
                      );
                    }

                    return (
                      <div className='space-y-3'>
                        {appointments.map(
                          (appointment: {
                            id: string | undefined;
                            appointmentDate: Date;
                            doctor: { name: string };
                            type: string;
                            price: number | null;
                          }) => (
                            <button
                              className={cn(
                                'flex cursor-pointer items-center justify-between rounded-lg border p-4 transition-colors focus:outline-none focus:ring-2 focus:ring-primary',
                                selectedIds.includes(appointment.id ?? '')
                                  ? 'border-primary bg-primary/5'
                                  : 'hover:bg-muted/50'
                              )}
                              key={appointment.id}
                              onClick={() => {
                                if (selectedIds.includes(appointment.id ?? '')) {
                                  field.handleChange(selectedIds.filter((id: string) => id !== appointment.id));
                                } else {
                                  field.handleChange([...selectedIds, appointment.id ?? '']);
                                }
                              }}
                              onKeyDown={e => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  if (selectedIds.includes(appointment.id ?? '')) {
                                    field.handleChange(selectedIds.filter((id: string) => id !== appointment.id));
                                  } else {
                                    field.handleChange([...(selectedIds ?? ''), appointment.id ?? '']);
                                  }
                                }
                              }}
                              type='button'
                            >
                              <div>
                                <div className='font-medium'>
                                  {format(new Date(appointment.appointmentDate), 'PPP')}
                                </div>
                                <div className='text-muted-foreground text-sm'>
                                  Dr. {appointment.doctor?.name} - {appointment.type}
                                </div>
                              </div>
                              <div className='font-semibold'>{formatCurrency(Number(appointment.price) ?? 0)}</div>
                            </button>
                          )
                        )}
                      </div>
                    );
                  }}
                </form.AppField>
              )}
            </div>

            {/* Discount & Tax */}
            <div className='space-y-4'>
              <h3 className='flex items-center gap-2 font-semibold text-lg'>
                <DollarSign className='h-5 w-5' />
                Discount & Tax
              </h3>
              <Separator />

              <FormSwitchField
                label='Apply Discount'
                name='applyDiscount'
              />

              {formValues.applyDiscount && (
                <div className='grid grid-cols-1 gap-4 md:grid-cols-2'>
                  <FormTextField
                    label='Discount Percentage (%)'
                    max={100}
                    min={0}
                    name='discountPercentage'
                    step={1}
                    type='number'
                  />
                  <FormTextField
                    label='Discount Amount'
                    min={0}
                    name='discountAmount'
                    step={0.01}
                    type='number'
                  />
                </div>
              )}

              <FormTextField
                label='Tax Rate (%)'
                max={100}
                min={0}
                name='taxRate'
                step={0.1}
                type='number'
              />
            </div>

            {/* Invoice Summary */}
            {formValues.appointmentIds.length > 0 && (
              <div className='space-y-4'>
                <h3 className='flex items-center gap-2 font-semibold text-lg'>
                  <DollarSign className='h-5 w-5' />
                  Invoice Summary
                </h3>
                <Separator />
                <div className='rounded-lg bg-muted p-4'>
                  <div className='space-y-2'>
                    <div className='flex justify-between'>
                      <span className='text-muted-foreground'>Subtotal:</span>
                      <span>{formatCurrency(subtotal)}</span>
                    </div>
                    {discountValue > 0 && (
                      <div className='flex justify-between text-green-600'>
                        <span>Discount:</span>
                        <span>-{formatCurrency(discountValue)}</span>
                      </div>
                    )}
                    {formValues.taxRate > 0 && (
                      <div className='flex justify-between'>
                        <span className='text-muted-foreground'>Tax ({formValues.taxRate}%):</span>
                        <span>{formatCurrency(taxAmount)}</span>
                      </div>
                    )}
                    <Separator />
                    <div className='flex justify-between font-bold text-lg'>
                      <span>Total:</span>
                      <span>{formatCurrency(total)}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Notes */}
            <FormTextareaField
              label='Invoice Notes'
              name='notes'
              placeholder='Any additional notes or payment instructions...'
              rows={3}
            />

            {/* Delivery Options */}
            <FormSwitchField
              description='Send invoice to patient via email/SMS'
              label='Send Invoice to Patient'
              name='sendToPatient'
            />

            {/* Actions */}
            <Separator />
            <div className='flex justify-end gap-4'>
              {onCancel && (
                <Button
                  disabled={isPending}
                  onClick={onCancel}
                  type='button'
                  variant='outline'
                >
                  Cancel
                </Button>
              )}
              <form.SubmitButton disabled={isPending}>{isPending ? 'Creating...' : 'Create Invoice'}</form.SubmitButton>
            </div>
          </form.Form>
        </form.AppForm>
      </CardContent>
    </Card>
  );
}

// Receipt Viewer Component
type ReceiptViewerProps = {
  paymentId: string;
  onClose?: () => void;
};

export function ReceiptViewer({ paymentId, onClose: _onClose }: ReceiptViewerProps) {
  const { data: payment, isLoading } = useQuery({
    queryKey: ['payment', paymentId],
    queryFn: async () => {
      const response = await fetch(`/api/payments/${paymentId}`);
      if (!response.ok) throw new Error('Failed to fetch payment');
      return response.json();
    }
  });

  if (isLoading) {
    return (
      <Card>
        <CardContent className='py-8 text-center'>Loading receipt...</CardContent>
      </Card>
    );
  }

  if (!payment) {
    return (
      <Card>
        <CardContent className='py-8 text-center text-red-500'>Payment not found</CardContent>
      </Card>
    );
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  return (
    <Card className='mx-auto max-w-2xl'>
      <CardHeader className='text-center'>
        <CardTitle className='font-bold text-2xl'>Payment Receipt</CardTitle>
        <p className='text-muted-foreground'>Receipt #{payment.receiptNumber}</p>
      </CardHeader>
      <CardContent className='space-y-6'>
        <div className='flex justify-between border-b pb-4'>
          <div>
            <p className='font-medium'>Patient:</p>
            <p>
              {payment.patient?.firstName} {payment.patient?.lastName}
            </p>
          </div>
          <div className='text-right'>
            <p className='font-medium'>Date:</p>
            <p>{format(new Date(payment.paymentDate), 'PPP')}</p>
          </div>
        </div>

        <div className='space-y-2'>
          <div className='flex justify-between'>
            <span>Amount Paid:</span>
            <span className='font-bold'>{formatCurrency(payment.amountPaid ?? payment.amount)}</span>
          </div>
          {payment.discount > 0 && (
            <div className='flex justify-between text-green-600'>
              <span>Discount:</span>
              <span>-{formatCurrency(payment.discount)}</span>
            </div>
          )}
          <div className='flex justify-between'>
            <span>Payment Method:</span>
            <span className='capitalize'>{payment.paymentMethod?.toLowerCase()}</span>
          </div>
          <div className='flex justify-between'>
            <span>Status:</span>
            <Badge
              className={cn(
                payment.status === 'PAID' && 'bg-green-500',
                payment.status === 'PARTIAL' && 'bg-yellow-500'
              )}
            >
              {payment.status}
            </Badge>
          </div>
        </div>

        {payment.notes && (
          <>
            <Separator />
            <div>
              <p className='font-medium'>Notes:</p>
              <p className='text-muted-foreground text-sm'>{payment.notes}</p>
            </div>
          </>
        )}

        <Separator />
        <div className='text-center text-muted-foreground text-sm'>
          <p>Thank you for your payment!</p>
          <p>For questions, please contact the clinic.</p>
        </div>
      </CardContent>
    </Card>
  );
}
