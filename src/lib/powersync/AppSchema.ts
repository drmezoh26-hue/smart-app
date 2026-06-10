import { column, Schema, Table } from '@powersync/web';

export const AppSchema = new Schema({
  patients: new Table(
    {
      id: column.text,
      firstName: column.text,
      lastName: column.text,
      dateOfBirth: column.integer,
      gender: column.text,
      phone: column.text,
      email: column.text,
      maritalStatus: column.text,
      address: column.text,
      emergencyContactName: column.text,
      emergencyContactNumber: column.text,
      relation: column.text,
      bloodGroup: column.text,
      allergies: column.text,
      medicalConditions: column.text,
      medicalHistory: column.text,
      insuranceProvider: column.text,
      insuranceNumber: column.text,
      img: column.text,
      colorCode: column.text,
      isDeleted: column.integer,
      createdBy: column.text,
      updatedBy: column.text,
      createdAt: column.integer,
      updatedAt: column.integer
    },
    { indexes: { email: ['email'], phone: ['phone'] } }
  ),

  doctors: new Table(
    {
      id: column.text,
      email: column.text,
      name: column.text,
      specialization: column.text,
      licenseNumber: column.text,
      phone: column.text,
      address: column.text,
      department: column.text,
      img: column.text,
      colorCode: column.text,
      availabilityStatus: column.text,
      type: column.text,
      isDeleted: column.integer,
      createdBy: column.text,
      updatedBy: column.text,
      createdAt: column.integer,
      updatedAt: column.integer
    },
    { indexes: { email: ['email'], specialization: ['specialization'] } }
  ),

  appointments: new Table(
    {
      id: column.integer,
      patientId: column.text,
      doctorId: column.text,
      appointmentDate: column.integer,
      time: column.text,
      status: column.text,
      type: column.text,
      note: column.text,
      reason: column.text,
      createdBy: column.text,
      updatedBy: column.text,
      createdAt: column.integer,
      updatedAt: column.integer
    },
    { indexes: { patientId: ['patientId'], doctorId: ['doctorId'], appointmentDate: ['appointmentDate'] } }
  ),

  medicalRecords: new Table(
    {
      id: column.integer,
      patientId: column.text,
      appointmentId: column.integer,
      doctorId: column.text,
      treatmentPlan: column.text,
      prescriptions: column.text,
      labRequest: column.text,
      notes: column.text,
      createdBy: column.text,
      updatedBy: column.text,
      createdAt: column.integer,
      updatedAt: column.integer
    },
    { indexes: { patientId: ['patientId'], doctorId: ['doctorId'] } }
  ),

  vitalSigns: new Table(
    {
      id: column.integer,
      patientId: column.text,
      medicalId: column.integer,
      takenAt: column.integer,
      bodyTemperature: column.real,
      systolic: column.integer,
      diastolic: column.integer,
      heartRate: column.integer,
      respiratoryRate: column.integer,
      oxygenSaturation: column.integer,
      weight: column.real,
      height: column.real,
      createdBy: column.text,
      updatedBy: column.text,
      createdAt: column.integer,
      updatedAt: column.integer
    },
    { indexes: { patientId: ['patientId'], medicalId: ['medicalId'] } }
  ),

  payments: new Table(
    {
      id: column.integer,
      patientId: column.text,
      appointmentId: column.integer,
      billDate: column.integer,
      paymentDate: column.integer,
      discount: column.real,
      totalAmount: column.real,
      amountPaid: column.real,
      paymentMethod: column.text,
      status: column.text,
      receiptNumber: column.integer,
      createdBy: column.text,
      updatedBy: column.text,
      createdAt: column.integer,
      updatedAt: column.integer
    },
    { indexes: { patientId: ['patientId'], status: ['status'] } }
  ),

  services: new Table({
    id: column.integer,
    serviceName: column.text,
    description: column.text,
    price: column.real,
    createdBy: column.text,
    updatedBy: column.text,
    createdAt: column.integer,
    updatedAt: column.integer
  }),
  todos: new Table(
    {
      createdAt: column.text,
      description: column.text,
      completed: column.integer
    },
    { indexes: { createdAt: ['createdAt'] } }
  )
});

export type Database = (typeof AppSchema)['types'];
export type PatientRecord = Database['patients'];
export type DoctorRecord = Database['doctors'];
export type AppointmentRecord = Database['appointments'];
export type MedicalRecordRecord = Database['medicalRecords'];
export type VitalSignRecord = Database['vitalSigns'];
export type PaymentRecord = Database['payments'];
export type ServiceRecord = Database['services'];
export type TodoRecord = Database['todos'];
