import db from '../lib/db';
import type { GrowthRecord } from '../types/interfaces';
import { toNumber } from './decimal';

export function calculateAgeInMonths(dateOfBirth: Date): number {
  const today = new Date();
  let months = (today.getFullYear() - dateOfBirth.getFullYear()) * 12;
  months += today.getMonth() - dateOfBirth.getMonth();
  return months;
}

export async function checkVaccinationDue(patientId: string): Promise<boolean> {
  // Logic to check if patient has due vaccinations
  const dueVaccinations = await db.vaccineSchedule.count({
    where: {
      isMandatory: true,
      immunizations: {
        some: {
          patientId
        }
      }

      // Add logic for due dates based on patient's age
    }
  });
  return dueVaccinations > 0;
}

export function checkGrowthAlert(growthRecord: GrowthRecord | null): boolean {
  if (!growthRecord) return false;
  // Check if growth metrics are outside normal ranges
  const weightForAgeZ = Math.abs(toNumber(growthRecord.weightForAgeZ) || 0);
  return weightForAgeZ > 2; // Z-score > 2 indicates potential concern
}

export function getStartDate(period: 'week' | 'month' | 'year'): Date {
  const date = new Date();
  switch (period) {
    case 'week':
      date.setDate(date.getDate() - 7);
      break;
    case 'month':
      date.setMonth(date.getMonth() - 1);
      break;
    case 'year':
      date.setFullYear(date.getFullYear() - 1);
      break;
  }
  return date;
}

export async function getTimeLeftForAppointment(appointmentId: string): Promise<string> {
  const record = await db.appointment.findFirst({
    include: {
      patient: true,
      doctor: true,
      clinic: true,
      service: true
    },
    where: { id: appointmentId }
  });

  if (!record?.appointmentDate) {
    return 'Appointment not found or date missing';
  }

  const now = new Date();
  const appointmentTime = new Date(record.appointmentDate);

  const diffMs = appointmentTime.getTime() - now.getTime();
  if (diffMs < 0) return 'Appointment has already passed';

  const diffMins = Math.floor(diffMs / (1000 * 60));
  const hours = Math.floor(diffMins / 60);
  const mins = diffMins % 60;

  if (hours > 0) {
    return `${hours} hours and ${mins} minutes remaining`;
  }
  return `${mins} minutes remaining`;
}
