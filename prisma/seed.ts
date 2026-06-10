import { faker } from '@faker-js/faker';
import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient, type Role } from '#/generated/prisma/client';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL ?? ''
});

const prisma = new PrismaClient({ adapter });

// Configuration
const SEED_CONFIG = {
  PATIENTS_COUNT: 50,
  DOCTORS_COUNT: 10,
  STAFF_COUNT: 15,
  APPOINTMENTS_PER_PATIENT: 3,
  RECORDS_PER_PATIENT: 2,
  SERVICES_COUNT: 20
};

// Helper Functions
function generateRandomDate(start: Date, end: Date): Date {
  return faker.date.between({ from: start, to: end });
}

function generatePhoneNumber(): string {
  return faker.phone.number({ style: 'international' });
}

// Main Seed Function
async function main() {
  console.log('🌱 Starting database seeding...');

  // Clear existing data in correct order (respecting foreign keys)
  console.log('🧹 Clearing existing data...');
  await prisma.patientBills.deleteMany();
  await prisma.labTest.deleteMany();
  await prisma.diagnosis.deleteMany();
  await prisma.vitalSigns.deleteMany();
  await prisma.medicalRecords.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.rating.deleteMany();
  await prisma.growthMeasurement.deleteMany();
  await prisma.immunizationRecord.deleteMany();
  await prisma.developmentalMilestone.deleteMany();
  await prisma.workingDays.deleteMany();
  await prisma.services.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.doctor.deleteMany();
  await prisma.staff.deleteMany();

  // 1. Create Services
  console.log('📋 Creating services...');
  const services = [];
  const serviceNames = [
    'General Consultation',
    'Pediatric Checkup',
    'Cardiology Consultation',
    'Dental Checkup',
    'Eye Examination',
    'Blood Test',
    'X-Ray',
    'MRI Scan',
    'CT Scan',
    'Ultrasound',
    'ECG',
    'Physical Therapy',
    'Vaccination',
    'Emergency Care',
    'Surgery Consultation',
    'Nutrition Counseling',
    'Mental Health Session',
    'Skin Check',
    'Allergy Test',
    'Prenatal Checkup'
  ];

  for (let i = 0; i < SEED_CONFIG.SERVICES_COUNT; i++) {
    const service = await prisma.services.create({
      data: {
        serviceName:
          serviceNames[i % serviceNames.length] +
          (i >= serviceNames.length ? ` ${Math.floor(i / serviceNames.length) + 1}` : ''),
        description: faker.lorem.sentence(),
        price: Number.parseFloat(faker.commerce.price({ min: 50, max: 500 })),
        createdBy: 'seed_script',
        updatedBy: 'seed_script'
      }
    });
    services.push(service);
  }
  console.log(`✅ Created ${services.length} services`);

  // 2. Create Doctors
  console.log('👨‍⚕️ Creating doctors...');
  const doctors = [];
  const specializations = [
    'Cardiology',
    'Pediatrics',
    'Neurology',
    'Orthopedics',
    'Dermatology',
    'Psychiatry',
    'Ophthalmology',
    'ENT',
    'Gynecology',
    'General Medicine'
  ];

  for (let i = 0; i < SEED_CONFIG.DOCTORS_COUNT; i++) {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    const doctor = await prisma.doctor.create({
      data: {
        id: faker.string.uuid(),
        email: faker.internet.email({ firstName, lastName }).toLowerCase(),
        name: `${firstName} ${lastName}`,
        specialization: faker.helpers.arrayElement(specializations),
        licenseNumber: faker.string.alphanumeric(10).toUpperCase(),
        phone: generatePhoneNumber(),
        address: faker.location.streetAddress(),
        department: faker.helpers.arrayElement(['General Medicine', 'Surgery', 'Pediatrics', 'Cardiology']),
        img: faker.image.avatar(),
        colorCode: faker.color.rgb(),
        availabilityStatus: faker.helpers.arrayElement(['Available', 'Busy', 'On Leave']),
        type: faker.helpers.arrayElement(['FULL', 'PART']),
        createdBy: 'seed_script',
        updatedBy: 'seed_script'
      }
    });

    // Add working days for each doctor
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    for (const day of days) {
      await prisma.workingDays.create({
        data: {
          doctorId: doctor.id,
          day: day,
          startTime: '09:00',
          closeTime: '17:00',
          createdBy: 'seed_script',
          updatedBy: 'seed_script'
        }
      });
    }

    doctors.push(doctor);
  }
  console.log(`✅ Created ${doctors.length} doctors`);

  // 3. Create Staff
  console.log('👥 Creating staff...');
  const staff = [];
  const roles = ['ADMIN', 'NURSE', 'LAB_TECHNICIAN', 'CASHIER'];

  for (let i = 0; i < SEED_CONFIG.STAFF_COUNT; i++) {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    const staffMember = await prisma.staff.create({
      data: {
        id: faker.string.uuid(),
        email: faker.internet.email({ firstName, lastName }).toLowerCase(),
        name: `${firstName} ${lastName}`,
        phone: generatePhoneNumber(),
        address: faker.location.streetAddress(),
        department: faker.helpers.arrayElement(['Administration', 'Nursing', 'Laboratory', 'Billing']),
        img: faker.image.avatar(),
        licenseNumber: faker.helpers.arrayElement(roles) === 'LAB_TECHNICIAN' ? faker.string.alphanumeric(8) : null,
        colorCode: faker.color.rgb(),
        role: faker.helpers.arrayElement(roles) as Role,
        status: faker.helpers.arrayElement(['ACTIVE', 'INACTIVE']),
        createdBy: 'seed_script',
        updatedBy: 'seed_script'
      }
    });
    staff.push(staffMember);
  }
  console.log(`✅ Created ${staff.length} staff members`);

  // 4. Create Patients
  console.log('👤 Creating patients...');
  const patients = [];
  const bloodGroups = ['A_POS', 'A_NEG', 'B_POS', 'B_NEG', 'AB_POS', 'AB_NEG', 'O_POS', 'O_NEG'];

  for (let i = 0; i < SEED_CONFIG.PATIENTS_COUNT; i++) {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    const patient = await prisma.patient.create({
      data: {
        id: faker.string.uuid(),
        firstName,
        lastName,
        dateOfBirth: faker.date.birthdate({ min: 0, max: 90, mode: 'age' }),
        gender: faker.helpers.arrayElement(['MALE', 'FEMALE']),
        phone: generatePhoneNumber(),
        email: faker.internet.email({ firstName, lastName }).toLowerCase(),
        maritalStatus: faker.helpers.arrayElement(['SINGLE', 'MARRIED', 'DIVORCED', 'WIDOWED']),
        address: faker.location.streetAddress(),
        emergencyContactName: faker.person.fullName(),
        emergencyContactNumber: generatePhoneNumber(),
        relation: faker.helpers.arrayElement(['Spouse', 'Parent', 'Child', 'Sibling']),
        bloodGroup: faker.helpers.arrayElement(bloodGroups),
        allergies: faker.helpers.maybe(() => faker.helpers.arrayElement(['Peanuts', 'Penicillin', 'Latex', 'Dust']), {
          probability: 0.3
        }),
        medicalConditions: faker.helpers.maybe(
          () => faker.helpers.arrayElement(['Hypertension', 'Diabetes', 'Asthma', 'None']),
          { probability: 0.4 }
        ),
        medicalHistory: faker.helpers.maybe(() => faker.lorem.sentence(), { probability: 0.3 }),
        insuranceProvider: faker.helpers.maybe(() => faker.company.name(), { probability: 0.6 }),
        insuranceNumber: faker.helpers.maybe(() => faker.string.alphanumeric(12).toUpperCase(), { probability: 0.6 }),
        img: faker.image.avatar(),
        colorCode: faker.color.rgb(),
        createdBy: 'seed_script',
        updatedBy: 'seed_script'
      }
    });
    patients.push(patient);
  }
  console.log(`✅ Created ${patients.length} patients`);

  // 5. Create Appointments, Medical Records, and related data
  console.log('📅 Creating appointments and medical records...');

  for (const patient of patients) {
    const numAppointments = faker.number.int({ min: 1, max: SEED_CONFIG.APPOINTMENTS_PER_PATIENT });

    for (let i = 0; i < numAppointments; i++) {
      const doctor = faker.helpers.arrayElement(doctors);
      const appointmentDate = generateRandomDate(new Date(2024, 0, 1), new Date(2025, 11, 31));

      // Create Appointment
      const appointment = await prisma.appointment.create({
        data: {
          patientId: patient.id,
          doctorId: doctor.id,
          appointmentDate: appointmentDate,
          time: faker.helpers.arrayElement(['09:00', '10:00', '11:00', '14:00', '15:00', '16:00']),
          status: faker.helpers.arrayElement(['PENDING', 'SCHEDULED', 'COMPLETED', 'CANCELLED']),
          type: faker.helpers.arrayElement(['General', 'Emergency', 'Follow-up', 'Consultation']),
          note: faker.helpers.maybe(() => faker.lorem.sentence(), { probability: 0.5 }),
          reason: faker.lorem.sentence(),
          createdBy: 'seed_script',
          updatedBy: 'seed_script'
        }
      });

      // Create Payment for completed appointments
      if (appointment.status === 'COMPLETED') {
        const totalAmount = Number.parseFloat(faker.commerce.price({ min: 100, max: 1000 }));
        const amountPaid = faker.helpers.arrayElement([totalAmount, totalAmount * 0.5, 0]);

        const payment = await prisma.payment.create({
          data: {
            patientId: patient.id,
            appointmentId: appointment.id,
            billDate: appointment.appointmentDate,
            paymentDate: faker.date.between({ from: appointment.appointmentDate, to: new Date() }),
            discount: Number.parseFloat(faker.commerce.price({ min: 0, max: 100 })),
            totalAmount: totalAmount,
            amountPaid: amountPaid,
            paymentMethod: faker.helpers.arrayElement(['CASH', 'CARD']),
            status: amountPaid === totalAmount ? 'PAID' : amountPaid === 0 ? 'UNPAID' : 'PART',
            createdBy: 'seed_script',
            updatedBy: 'seed_script'
          }
        });

        // Add random services to the bill
        const numServices = faker.number.int({ min: 1, max: 4 });
        const selectedServices = faker.helpers.arrayElements(services, numServices);

        for (const service of selectedServices) {
          await prisma.patientBills.create({
            data: {
              billId: payment.id,
              serviceId: service.id,
              serviceDate: appointment.appointmentDate,
              quantity: faker.number.int({ min: 1, max: 3 }),
              unitCost: service.price,
              totalCost: service.price,
              createdBy: 'seed_script',
              updatedBy: 'seed_script'
            }
          });
        }
      }

      // Create Medical Record for completed appointments
      if (appointment.status === 'COMPLETED') {
        const medicalRecord = await prisma.medicalRecords.create({
          data: {
            patientId: patient.id,
            appointmentId: appointment.id,
            doctorId: doctor.id,
            treatmentPlan: faker.lorem.paragraph(),
            prescriptions: faker.lorem.sentence(),
            labRequest: faker.helpers.maybe(() => faker.lorem.sentence(), { probability: 0.3 }),
            notes: faker.lorem.paragraph(),
            createdBy: 'seed_script',
            updatedBy: 'seed_script'
          }
        });

        // Create Vital Signs
        await prisma.vitalSigns.create({
          data: {
            patientId: patient.id,
            medicalId: medicalRecord.id,
            takenAt: appointment.appointmentDate,
            bodyTemperature: Number.parseFloat(
              faker.number.float({ min: 36.0, max: 39.0, fractionDigits: 1 }).toFixed(1)
            ),
            systolic: faker.number.int({ min: 90, max: 140 }),
            diastolic: faker.number.int({ min: 60, max: 90 }),
            heartRate: faker.number.int({ min: 60, max: 100 }),
            respiratoryRate: faker.number.int({ min: 12, max: 20 }),
            oxygenSaturation: faker.number.int({ min: 95, max: 100 }),
            weight: Number.parseFloat(faker.number.float({ min: 50, max: 100, fractionDigits: 1 }).toFixed(1)),
            height: Number.parseFloat(faker.number.float({ min: 150, max: 190, fractionDigits: 1 }).toFixed(1)),
            createdBy: 'seed_script',
            updatedBy: 'seed_script'
          }
        });

        // Create Diagnosis
        await prisma.diagnosis.create({
          data: {
            patientId: patient.id,
            medicalId: medicalRecord.id,
            doctorId: doctor.id,
            symptoms: faker.lorem.sentence(),
            diagnosis: faker.lorem.sentence(),
            notes: faker.lorem.paragraph(),
            prescribedMedications: faker.lorem.sentence(),
            followUpPlan: faker.helpers.maybe(() => faker.lorem.sentence(), { probability: 0.5 }),
            createdBy: 'seed_script',
            updatedBy: 'seed_script'
          }
        });

        // Create Lab Tests (sometimes)
        if (faker.datatype.boolean({ probability: 0.3 })) {
          await prisma.labTest.create({
            data: {
              recordId: medicalRecord.id,
              testDate: appointment.appointmentDate,
              result: faker.helpers.arrayElement(['Normal', 'Abnormal', 'Pending', 'Positive', 'Negative']),
              status: faker.helpers.arrayElement(['Completed', 'Pending', 'In Progress']),
              notes: faker.lorem.sentence(),
              serviceId: faker.helpers.arrayElement(services).id,
              createdBy: 'seed_script',
              updatedBy: 'seed_script'
            }
          });
        }
      }
    }

    // Create Growth Measurements (for pediatric patients)
    if (faker.datatype.boolean({ probability: 0.3 })) {
      const numMeasurements = faker.number.int({ min: 1, max: 5 });
      for (let i = 0; i < numMeasurements; i++) {
        await prisma.growthMeasurement.create({
          data: {
            patientId: patient.id,
            date: generateRandomDate(new Date(2024, 0, 1), new Date()),
            height: Number.parseFloat(faker.number.float({ min: 50, max: 180, fractionDigits: 1 }).toFixed(1)),
            weight: Number.parseFloat(faker.number.float({ min: 3, max: 80, fractionDigits: 1 }).toFixed(1)),
            headCircumference: Number.parseFloat(
              faker.number.float({ min: 30, max: 55, fractionDigits: 1 }).toFixed(1)
            ),
            notes: faker.lorem.sentence(),
            createdBy: 'seed_script',
            updatedBy: 'seed_script'
          }
        });
      }
    }

    // Create Immunization Records
    const vaccines = ['MMR', 'DTaP', 'Hepatitis B', 'Polio', 'HPV', 'Flu', 'COVID-19'];
    const numImmunizations = faker.number.int({ min: 0, max: 5 });
    for (let i = 0; i < numImmunizations; i++) {
      await prisma.immunizationRecord.create({
        data: {
          patientId: patient.id,
          vaccineName: faker.helpers.arrayElement(vaccines),
          dateAdministered: generateRandomDate(new Date(2023, 0, 1), new Date()),
          administeredBy: faker.person.fullName(),
          notes: faker.lorem.sentence(),
          createdBy: 'seed_script',
          updatedBy: 'seed_script'
        }
      });
    }

    // Create Ratings
    const numRatings = faker.number.int({ min: 0, max: 3 });
    for (let i = 0; i < numRatings; i++) {
      await prisma.rating.create({
        data: {
          staffId: faker.helpers.arrayElement(doctors).id,
          patientId: patient.id,
          rating: faker.number.int({ min: 1, max: 5 }),
          comment: faker.lorem.sentence(),
          createdBy: 'seed_script',
          updatedBy: 'seed_script'
        }
      });
    }
  }

  console.log('✅ Created appointments and medical records');

  // 6. Create Audit Logs
  console.log('📝 Creating audit logs...');
  const actions = ['CREATE', 'UPDATE', 'DELETE', 'VIEW'];
  const modelTypes = ['Patient', 'Doctor', 'Appointment', 'Payment'];

  for (let i = 0; i < 100; i++) {
    await prisma.auditLog.create({
      data: {
        userId: faker.helpers.arrayElement([...doctors, ...staff, ...patients].map(p => p.id)),
        modelType: faker.helpers.arrayElement(modelTypes),
        modelId: faker.string.uuid(),
        action: faker.helpers.arrayElement(actions),
        details: faker.lorem.sentence()
      }
    });
  }
  console.log('✅ Created audit logs');

  console.log('🎉 Database seeding completed successfully!');
}

// Run the seed function
main()
  .catch(e => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
