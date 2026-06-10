// stores/index.ts
import { Store } from '@tanstack/store';

import type {
  Appointment as AppointmentType,
  Clinic as ClinicType,
  DevelopmentalMilestone as DevelopmentalMilestoneType,
  Doctor as DoctorType,
  FeedingLog as FeedingLogType,
  GrowthRecord as GrowthRecordType,
  Immunization as ImmunizationType,
  LabTest as LabTestType,
  Notification as NotificationType,
  Patient as PatientType,
  Payment as PaymentType,
  Prescription as PrescriptionType,
  Service as ServiceType,
  Staff as StaffType,
  User as UserType,
  VaccineSchedule as VaccineScheduleType,
  VitalSigns as VitalSignsType
} from '@/types/interfaces';

// ============================================================================
// Auth Store
// ============================================================================

interface AuthState {
  user: UserType | null;
  isLoading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  sessionToken: string | null;
}

export const authStore = new Store<AuthState>({
  user: null,
  isLoading: false,
  error: null,
  isAuthenticated: false,
  sessionToken: null
});

export const authActions = {
  setUser: (user: UserType | null) => {
    authStore.setState(prev => ({
      ...prev,
      user,
      isAuthenticated: !!user
    }));
  },
  setLoading: (isLoading: boolean) => {
    authStore.setState(state => ({ ...state, isLoading }));
  },
  setError: (error: string | null) => {
    authStore.setState(state => ({ ...state, error }));
  },
  logout: () => {
    authStore.setState(() => ({
      user: null,
      isLoading: false,
      error: null,
      isAuthenticated: false,
      sessionToken: null
    }));
  }
};

// ============================================================================
// Clinic Store
// ============================================================================

interface ClinicState {
  currentClinic: ClinicType | null;
  clinics: ClinicType[];
  isLoading: boolean;
  error: string | null;
}

export const clinicStore = new Store<ClinicState>({
  currentClinic: null,
  clinics: [],
  isLoading: false,
  error: null
});

export const clinicActions = {
  setCurrentClinic: (clinic: ClinicType | null) => {
    clinicStore.setState(state => ({ ...state, currentClinic: clinic }));
  },
  setClinics: (clinics: ClinicType[]) => {
    clinicStore.setState(state => ({ ...state, clinics }));
  },
  addClinic: (clinic: ClinicType) => {
    clinicStore.setState(state => ({
      ...state,
      clinics: [...state.clinics, clinic]
    }));
  },
  updateClinic: (id: string, updates: Partial<ClinicType>) => {
    clinicStore.setState(state => ({
      ...state,
      clinics: state.clinics.map(c => (c.id === id ? { ...c, ...updates } : c)),
      currentClinic: state.currentClinic?.id === id ? { ...state.currentClinic, ...updates } : state.currentClinic
    }));
  },
  setLoading: (isLoading: boolean) => {
    clinicStore.setState(state => ({ ...state, isLoading }));
  }
};

// ============================================================================
// Patient Store
// ============================================================================

interface PatientState {
  patients: PatientType[];
  currentPatient: PatientType | null;
  isLoading: boolean;
  error: string | null;
  totalCount: number;
  filters: {
    search: string;
    status: string | null;
    dateRange: { start: Date | null; end: Date | null } | null;
  };
}

export const patientStore = new Store<PatientState>({
  patients: [],
  currentPatient: null,
  isLoading: false,
  error: null,
  totalCount: 0,
  filters: {
    search: '',
    status: null,
    dateRange: null
  }
});

export const patientActions = {
  setPatients: (patients: PatientType[], totalCount?: number) => {
    patientStore.setState(state => ({
      ...state,
      patients,
      totalCount: totalCount ?? state.totalCount
    }));
  },
  setCurrentPatient: (patient: PatientType | null) => {
    patientStore.setState(state => ({ ...state, currentPatient: patient }));
  },
  addPatient: (patient: PatientType) => {
    patientStore.setState(state => ({
      ...state,
      patients: [patient, ...state.patients],
      totalCount: state.totalCount + 1
    }));
  },
  updatePatient: (id: string, updates: Partial<PatientType>) => {
    patientStore.setState(state => ({
      ...state,
      patients: state.patients.map(p => (p.id === id ? { ...p, ...updates } : p)),
      currentPatient: state.currentPatient?.id === id ? { ...state.currentPatient, ...updates } : state.currentPatient
    }));
  },
  deletePatient: (id: string) => {
    patientStore.setState(state => ({
      ...state,
      patients: state.patients.filter(p => p.id !== id),
      totalCount: state.totalCount - 1,
      currentPatient: state.currentPatient?.id === id ? null : state.currentPatient
    }));
  },
  setFilters: (filters: Partial<PatientState['filters']>) => {
    patientStore.setState(state => ({
      ...state,
      filters: { ...state.filters, ...filters }
    }));
  },
  setLoading: (isLoading: boolean) => {
    patientStore.setState(state => ({ ...state, isLoading }));
  }
};

// ============================================================================
// Appointment Store
// ============================================================================

interface AppointmentState {
  appointments: AppointmentType[];
  currentAppointment: AppointmentType | null;
  isLoading: boolean;
  error: string | null;
  selectedDate: Date | null;
  viewMode: 'day' | 'week' | 'month';
}

export const appointmentStore = new Store<AppointmentState>({
  appointments: [],
  currentAppointment: null,
  isLoading: false,
  error: null,
  selectedDate: new Date(),
  viewMode: 'day'
});

export const appointmentActions = {
  setAppointments: (appointments: AppointmentType[]) => {
    appointmentStore.setState(state => ({ ...state, appointments }));
  },
  setCurrentAppointment: (appointment: AppointmentType | null) => {
    appointmentStore.setState(state => ({
      ...state,
      currentAppointment: appointment
    }));
  },
  addAppointment: (appointment: AppointmentType) => {
    appointmentStore.setState(state => ({
      ...state,
      appointments: [...state.appointments, appointment]
    }));
  },
  updateAppointment: (id: string, updates: Partial<AppointmentType>) => {
    appointmentStore.setState(state => ({
      ...state,
      appointments: state.appointments.map(a => (a.id === id ? { ...a, ...updates } : a)),
      currentAppointment:
        state.currentAppointment?.id === id ? { ...state.currentAppointment, ...updates } : state.currentAppointment
    }));
  },
  deleteAppointment: (id: string) => {
    appointmentStore.setState(state => ({
      ...state,
      appointments: state.appointments.filter(a => a.id !== id),
      currentAppointment: state.currentAppointment?.id === id ? null : state.currentAppointment
    }));
  },
  setSelectedDate: (date: Date | null) => {
    appointmentStore.setState(state => ({ ...state, selectedDate: date }));
  },
  setViewMode: (viewMode: 'day' | 'week' | 'month') => {
    appointmentStore.setState(state => ({ ...state, viewMode }));
  },
  setLoading: (isLoading: boolean) => {
    appointmentStore.setState(state => ({ ...state, isLoading }));
  }
};

// ============================================================================
// Doctor Store
// ============================================================================

interface DoctorState {
  doctors: DoctorType[];
  currentDoctor: DoctorType | null;
  isLoading: boolean;
  error: string | null;
  specialties: string[];
}

export const doctorStore = new Store<DoctorState>({
  doctors: [],
  currentDoctor: null,
  isLoading: false,
  error: null,
  specialties: []
});

export const doctorActions = {
  setDoctors: (doctors: DoctorType[]) => {
    doctorStore.setState(state => ({ ...state, doctors }));
  },
  setCurrentDoctor: (doctor: DoctorType | null) => {
    doctorStore.setState(state => ({ ...state, currentDoctor: doctor }));
  },
  addDoctor: (doctor: DoctorType) => {
    doctorStore.setState(state => ({
      ...state,
      doctors: [...state.doctors, doctor]
    }));
  },
  updateDoctor: (id: string, updates: Partial<DoctorType>) => {
    doctorStore.setState(state => ({
      ...state,
      doctors: state.doctors.map(d => (d.id === id ? { ...d, ...updates } : d)),
      currentDoctor: state.currentDoctor?.id === id ? { ...state.currentDoctor, ...updates } : state.currentDoctor
    }));
  },
  setSpecialties: (specialties: string[]) => {
    doctorStore.setState(state => ({ ...state, specialties }));
  },
  setLoading: (isLoading: boolean) => {
    doctorStore.setState(state => ({ ...state, isLoading }));
  }
};

// ============================================================================
// Staff Store
// ============================================================================

interface StaffState {
  staff: StaffType[];
  currentStaff: StaffType | null;
  isLoading: boolean;
  error: string | null;
}

export const staffStore = new Store<StaffState>({
  staff: [],
  currentStaff: null,
  isLoading: false,
  error: null
});

export const staffActions = {
  setStaff: (staff: StaffType[]) => {
    staffStore.setState(state => ({ ...state, staff }));
  },
  setCurrentStaff: (staff: StaffType | null) => {
    staffStore.setState(state => ({ ...state, currentStaff: staff }));
  },
  addStaff: (staff: StaffType) => {
    staffStore.setState(state => ({
      ...state,
      staff: [...state.staff, staff]
    }));
  },
  updateStaff: (id: string, updates: Partial<StaffType>) => {
    staffStore.setState(state => ({
      ...state,
      staff: state.staff.map(s => (s.id === id ? { ...s, ...updates } : s)),
      currentStaff: state.currentStaff?.id === id ? { ...state.currentStaff, ...updates } : state.currentStaff
    }));
  },
  deleteStaff: (id: string) => {
    staffStore.setState(state => ({
      ...state,
      staff: state.staff.filter(s => s.id !== id),
      currentStaff: state.currentStaff?.id === id ? null : state.currentStaff
    }));
  },
  setLoading: (isLoading: boolean) => {
    staffStore.setState(state => ({ ...state, isLoading }));
  }
};

// ============================================================================
// Notification Store
// ============================================================================

interface NotificationState {
  notifications: NotificationType[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;
}

export const notificationStore = new Store<NotificationState>({
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  error: null
});

export const notificationActions = {
  setNotifications: (notifications: NotificationType[]) => {
    const unreadCount = notifications.filter(n => n.read === false).length;
    notificationStore.setState(state => ({
      ...state,
      notifications,
      unreadCount
    }));
  },
  addNotification: (notification: NotificationType) => {
    notificationStore.setState(state => ({
      ...state,
      notifications: [notification, ...state.notifications],
      unreadCount: notification.read === false ? state.unreadCount + 1 : state.unreadCount
    }));
  },
  markAsRead: (id: string) => {
    notificationStore.setState(state => {
      const updated = state.notifications.map(n =>
        n.id === id && n.read === false ? { ...n, status: 'read' as const } : n
      );
      const newUnreadCount = updated.filter(n => n.read === false).length;
      return { ...state, notifications: updated, unreadCount: newUnreadCount };
    });
  },
  markAllAsRead: () => {
    notificationStore.setState(state => ({
      ...state,
      notifications: state.notifications.map(n => ({
        ...n,
        status: 'read' as const
      })),
      unreadCount: 0
    }));
  },
  setLoading: (isLoading: boolean) => {
    notificationStore.setState(state => ({ ...state, isLoading }));
  }
};

// ============================================================================
// Pediatric Store - Growth Records
// ============================================================================

interface GrowthRecordState {
  records: GrowthRecordType[];
  currentRecord: GrowthRecordType | null;
  isLoading: boolean;
  error: string | null;
  chartData: { date: Date; weight: number; height: number; bmi: number }[];
}

export const growthRecordStore = new Store<GrowthRecordState>({
  records: [],
  currentRecord: null,
  isLoading: false,
  error: null,
  chartData: []
});

export const growthRecordActions = {
  setRecords: (records: GrowthRecordType[]) => {
    const chartData = records.map(r => ({
      date: r.date,
      weight: r.weight ?? 0,
      height: r.height ?? 0,
      bmi: r.bmi ?? 0
    }));
    growthRecordStore.setState(state => ({
      ...state,
      records,
      chartData
    }));
  },
  addRecord: (record: GrowthRecordType) => {
    growthRecordStore.setState(state => ({
      ...state,
      records: [...state.records, record],
      chartData: [
        ...state.chartData,
        {
          date: record.date,
          weight: record.weight ?? 0,
          height: record.height ?? 0,
          bmi: record.bmi ?? 0
        }
      ]
    }));
  },
  setCurrentRecord: (record: GrowthRecordType | null) => {
    growthRecordStore.setState(state => ({
      ...state,
      currentRecord: record
    }));
  },
  setLoading: (isLoading: boolean) => {
    growthRecordStore.setState(state => ({ ...state, isLoading }));
  }
};

// ============================================================================
// Pediatric Store - Immunizations
// ============================================================================

interface ImmunizationState {
  immunizations: ImmunizationType[];
  upcomingVaccines: ImmunizationType[];
  isLoading: boolean;
  error: string | null;
}

export const immunizationStore = new Store<ImmunizationState>({
  immunizations: [],
  upcomingVaccines: [],
  isLoading: false,
  error: null
});

export const immunizationActions = {
  setImmunizations: (immunizations: ImmunizationType[]) => {
    const upcoming = immunizations.filter(i => i.status === 'PENDING' || i.isOverDue);
    immunizationStore.setState(state => ({
      ...state,
      immunizations,
      upcomingVaccines: upcoming
    }));
  },
  addImmunization: (immunization: ImmunizationType) => {
    immunizationStore.setState(state => ({
      ...state,
      immunizations: [...state.immunizations, immunization],
      upcomingVaccines:
        immunization.status === 'PENDING' || immunization.isOverDue
          ? [...state.upcomingVaccines, immunization]
          : state.upcomingVaccines
    }));
  },
  updateImmunization: (id: string, updates: Partial<ImmunizationType>) => {
    immunizationStore.setState(state => ({
      ...state,
      immunizations: state.immunizations.map(i => (i.id === id ? { ...i, ...updates } : i)),
      upcomingVaccines: state.upcomingVaccines.filter(i => i.id !== id)
    }));
  },
  setLoading: (isLoading: boolean) => {
    immunizationStore.setState(state => ({ ...state, isLoading }));
  }
};

// ============================================================================
// Pediatric Store - Feeding Logs
// ============================================================================

interface FeedingLogState {
  logs: FeedingLogType[];
  currentLog: FeedingLogType | null;
  isLoading: boolean;
  error: string | null;
  stats: {
    totalFeedings: number;
    byType: Record<string, number>;
    averageDuration: number;
    totalAmount: number;
  } | null;
}

export const feedingLogStore = new Store<FeedingLogState>({
  logs: [],
  currentLog: null,
  isLoading: false,
  error: null,
  stats: null
});

export const feedingLogActions = {
  setLogs: (logs: FeedingLogType[]) => {
    const byType: Record<string, number> = {};
    let totalDuration = 0;
    let totalAmount = 0;

    logs.forEach(log => {
      byType[log.type] = (byType[log.type] || 0) + 1;
      totalDuration += log.duration ?? 0;
      totalAmount += log.amount ?? 0;
    });

    const stats = {
      totalFeedings: logs.length,
      byType,
      averageDuration: logs.length ? totalDuration / logs.length : 0,
      totalAmount
    };

    feedingLogStore.setState(state => ({ ...state, logs, stats }));
  },
  addLog: (log: FeedingLogType) => {
    feedingLogStore.setState(state => ({
      ...state,
      logs: [...state.logs, log]
    }));
    feedingLogActions.setLogs([...feedingLogStore.state.logs, log]);
  },
  setCurrentLog: (log: FeedingLogType | null) => {
    feedingLogStore.setState(state => ({ ...state, currentLog: log }));
  },
  setLoading: (isLoading: boolean) => {
    feedingLogStore.setState(state => ({ ...state, isLoading }));
  }
};

// ============================================================================
// Pediatric Store - Developmental Milestones
// ============================================================================

interface MilestonesState {
  milestones: DevelopmentalMilestoneType[];
  isLoading: boolean;
  error: string | null;
  byAgeGroup: Record<string, DevelopmentalMilestoneType[]>;
}

export const milestonesStore = new Store<MilestonesState>({
  milestones: [],
  isLoading: false,
  error: null,
  byAgeGroup: {}
});

export const milestoneActions = {
  setMilestones: (milestones: DevelopmentalMilestoneType[]) => {
    const byAgeGroup: Record<string, DevelopmentalMilestoneType[]> = {};
    milestones.forEach(m => {
      const age = m.age_achieved;
      if (!byAgeGroup[age]) byAgeGroup[age] = [];
      byAgeGroup[age].push(m);
    });
    milestonesStore.setState(state => ({ ...state, milestones, byAgeGroup }));
  },
  addMilestone: (milestone: DevelopmentalMilestoneType) => {
    milestonesStore.setState(state => ({
      ...state,
      milestones: [...state.milestones, milestone]
    }));
    milestoneActions.setMilestones([...milestonesStore.state.milestones, milestone]);
  },
  setLoading: (isLoading: boolean) => {
    milestonesStore.setState(state => ({ ...state, isLoading }));
  }
};

// ============================================================================
// Pediatric Store - Vaccine Schedule
// ============================================================================

interface VaccineScheduleState {
  schedules: VaccineScheduleType[];
  isLoading: boolean;
  error: string | null;
  mandatoryVaccines: VaccineScheduleType[];
}

export const vaccineScheduleStore = new Store<VaccineScheduleState>({
  schedules: [],
  isLoading: false,
  error: null,
  mandatoryVaccines: []
});

export const vaccineScheduleActions = {
  setSchedules: (schedules: VaccineScheduleType[]) => {
    const mandatory = schedules.filter(s => s.isMandatory);
    vaccineScheduleStore.setState(state => ({
      ...state,
      schedules,
      mandatoryVaccines: mandatory
    }));
  },
  setLoading: (isLoading: boolean) => {
    vaccineScheduleStore.setState(state => ({ ...state, isLoading }));
  }
};

// ============================================================================
// Prescription Store
// ============================================================================

interface PrescriptionState {
  prescriptions: PrescriptionType[];
  currentPrescription: PrescriptionType | null;
  isLoading: boolean;
  error: string | null;
  activePrescriptions: PrescriptionType[];
}

export const prescriptionStore = new Store<PrescriptionState>({
  prescriptions: [],
  currentPrescription: null,
  isLoading: false,
  error: null,
  activePrescriptions: []
});

export const prescriptionActions = {
  setPrescriptions: (prescriptions: PrescriptionType[]) => {
    const active = prescriptions.filter(p => p.status === 'active' || p.status === 'on_hold');
    prescriptionStore.setState(state => ({
      ...state,
      prescriptions,
      activePrescriptions: active
    }));
  },
  setCurrentPrescription: (prescription: PrescriptionType | null) => {
    prescriptionStore.setState(state => ({
      ...state,
      currentPrescription: prescription
    }));
  },
  addPrescription: (prescription: PrescriptionType) => {
    prescriptionStore.setState(state => ({
      ...state,
      prescriptions: [...state.prescriptions, prescription],
      activePrescriptions:
        prescription.status === 'active' || prescription.status === 'on_hold'
          ? [...state.activePrescriptions, prescription]
          : state.activePrescriptions
    }));
  },
  updatePrescription: (id: string, updates: Partial<PrescriptionType>) => {
    prescriptionStore.setState(state => ({
      ...state,
      prescriptions: state.prescriptions.map(p => (p.id === id ? { ...p, ...updates } : p)),
      activePrescriptions: state.activePrescriptions.filter(p => p.id !== id),
      currentPrescription:
        state.currentPrescription?.id === id ? { ...state.currentPrescription, ...updates } : state.currentPrescription
    }));
  },
  setLoading: (isLoading: boolean) => {
    prescriptionStore.setState(state => ({ ...state, isLoading }));
  }
};

// ============================================================================
// Vital Signs Store
// ============================================================================

interface VitalSignsState {
  vitals: VitalSignsType[];
  currentVitals: VitalSignsType | null;
  isLoading: boolean;
  error: string | null;
  trends: {
    systolic: number[];
    diastolic: number[];
    heartRate: number[];
    recordedAt: Date[];
  } | null;
}

export const vitalSignsStore = new Store<VitalSignsState>({
  vitals: [],
  currentVitals: null,
  isLoading: false,
  error: null,
  trends: null
});

export const vitalSignsActions = {
  setVitals: (vitals: VitalSignsType[]) => {
    const sorted = [...vitals].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    const trends = {
      systolic: sorted.map(v => v.systolic ?? 0),
      diastolic: sorted.map(v => v.diastolic ?? 0),
      heartRate: sorted.map(v => v.heartRate ?? 0),
      recordedAt: sorted.map(v => v.createdAt)
    };
    vitalSignsStore.setState(state => ({ ...state, vitals: sorted, trends }));
  },
  addVitals: (vitals: VitalSignsType) => {
    vitalSignsStore.setState(state => ({
      ...state,
      vitals: [...state.vitals, vitals]
    }));
    vitalSignsActions.setVitals([...vitalSignsStore.state.vitals, vitals]);
  },
  setCurrentVitals: (vitals: VitalSignsType | null) => {
    vitalSignsStore.setState(state => ({ ...state, currentVitals: vitals }));
  },
  setLoading: (isLoading: boolean) => {
    vitalSignsStore.setState(state => ({ ...state, isLoading }));
  }
};

// ============================================================================
// Service Store
// ============================================================================

interface ServiceState {
  services: ServiceType[];
  isLoading: boolean;
  error: string | null;
  categories: string[];
}

export const serviceStore = new Store<ServiceState>({
  services: [],
  isLoading: false,
  error: null,
  categories: []
});

export const serviceActions = {
  setServices: (services: ServiceType[]) => {
    const categories = [...new Set(services.map(s => s.category).filter(Boolean))] as string[];
    serviceStore.setState(state => ({
      ...state,
      services,
      categories
    }));
  },
  addService: (service: ServiceType) => {
    serviceStore.setState(state => ({
      ...state,
      services: [...state.services, service]
    }));
    serviceActions.setServices([...serviceStore.state.services, service]);
  },
  updateService: (id: string, updates: Partial<ServiceType>) => {
    serviceStore.setState(state => ({
      ...state,
      services: state.services.map(s => (s.id === id ? { ...s, ...updates } : s))
    }));
  },
  deleteService: (id: string) => {
    serviceStore.setState(state => ({
      ...state,
      services: state.services.filter(s => s.id !== id)
    }));
  },
  setLoading: (isLoading: boolean) => {
    serviceStore.setState(state => ({ ...state, isLoading }));
  }
};

// ============================================================================
// Payment Store
// ============================================================================

interface PaymentState {
  payments: PaymentType[];
  currentPayment: PaymentType | null;
  isLoading: boolean;
  error: string | null;
  totalRevenue: number;
  pendingAmount: number;
}

export const paymentStore = new Store<PaymentState>({
  payments: [],
  currentPayment: null,
  isLoading: false,
  error: null,
  totalRevenue: 0,
  pendingAmount: 0
});

export const paymentActions = {
  setPayments: (payments: PaymentType[]) => {
    const totalRevenue = payments
      .filter(p => p.status === 'PAID')
      .reduce((sum, p) => sum + (p.amountPaid ?? p.amountPaid ?? 0), 0);
    const pendingAmount = payments
      .filter(p => p.status === 'UNPAID' || p.status === 'PART')
      .reduce((sum, p) => sum + ((p.totalAmount ?? p.totalAmount ?? 0) - (p.amountPaid ?? 0)), 0);
    paymentStore.setState(state => ({
      ...state,
      payments,
      totalRevenue,
      pendingAmount
    }));
  },
  addPayment: (payment: PaymentType) => {
    paymentStore.setState(state => ({
      ...state,
      payments: [...state.payments, payment]
    }));
    paymentActions.setPayments([...paymentStore.state.payments, payment]);
  },
  setCurrentPayment: (payment: PaymentType | null) => {
    paymentStore.setState(state => ({ ...state, currentPayment: payment }));
  },
  setLoading: (isLoading: boolean) => {
    paymentStore.setState(state => ({ ...state, isLoading }));
  }
};

// ============================================================================
// Lab Test Store
// ============================================================================

interface LabTestState {
  labTests: LabTestType[];
  currentLabTest: LabTestType | null;
  isLoading: boolean;
  error: string | null;
  pendingTests: LabTestType[];
}

export const labTestStore = new Store<LabTestState>({
  labTests: [],
  currentLabTest: null,
  isLoading: false,
  error: null,
  pendingTests: []
});

export const labTestActions = {
  setLabTests: (labTests: LabTestType[]) => {
    const pending = labTests.filter(t => t.status === 'PENDING' || t.status === 'REVIEWED');
    labTestStore.setState(state => ({
      ...state,
      labTests,
      pendingTests: pending
    }));
  },
  addLabTest: (labTest: LabTestType) => {
    labTestStore.setState(state => ({
      ...state,
      labTests: [...state.labTests, labTest],
      pendingTests:
        labTest.status === 'PENDING' || labTest.status === 'REVIEWED'
          ? [...state.pendingTests, labTest]
          : state.pendingTests
    }));
  },
  updateLabTest: (id: string, updates: Partial<LabTestType>) => {
    labTestStore.setState(state => ({
      ...state,
      labTests: state.labTests.map(t => (t.id === id ? { ...t, ...updates } : t)),
      pendingTests: state.pendingTests.filter(t => t.id !== id)
    }));
  },
  setCurrentLabTest: (labTest: LabTestType | null) => {
    labTestStore.setState(state => ({ ...state, currentLabTest: labTest }));
  },
  setLoading: (isLoading: boolean) => {
    labTestStore.setState(state => ({ ...state, isLoading }));
  }
};

// ============================================================================
// UI Store (for global UI state)
// ============================================================================

interface UIState {
  sidebarOpen: boolean;
  theme: 'light' | 'dark' | 'system';
  notificationsEnabled: boolean;
  currentModule: 'dashboard' | 'patients' | 'appointments' | 'prescriptions' | 'pediatrics' | 'billing' | 'reports';
  loadingOverlay: boolean;
  toasts: Array<{
    id: string;
    message: string;
    type: 'success' | 'error' | 'info' | 'warning';
  }>;
}

export const uiStore = new Store<UIState>({
  sidebarOpen: true,
  theme: 'system',
  notificationsEnabled: true,
  currentModule: 'dashboard',
  loadingOverlay: false,
  toasts: []
});

export const uiActions = {
  toggleSidebar: () => {
    uiStore.setState(state => ({
      ...state,
      sidebarOpen: !state.sidebarOpen
    }));
  },
  setTheme: (theme: UIState['theme']) => {
    uiStore.setState(state => ({ ...state, theme }));
  },
  setCurrentModule: (module: UIState['currentModule']) => {
    uiStore.setState(state => ({ ...state, currentModule: module }));
  },
  setLoadingOverlay: (loading: boolean) => {
    uiStore.setState(state => ({ ...state, loadingOverlay: loading }));
  },
  addToast: (toast: { message: string; type: UIState['toasts'][number]['type'] }) => {
    const id = Date.now().toString();
    uiStore.setState(state => ({
      ...state,
      toasts: [...state.toasts, { id, message: toast.message, type: toast.type }]
    }));
    setTimeout(() => {
      uiStore.setState(state => ({
        ...state,
        toasts: state.toasts.filter(t => t.id !== id)
      }));
    }, 5000);
  },
  removeToast: (id: string) => {
    uiStore.setState(state => ({
      ...state,
      toasts: state.toasts.filter(t => t.id !== id)
    }));
  }
};

// ============================================================================
// Example derived store (full name pattern)
// ============================================================================

export const demoStore = new Store({
  firstName: 'Jane',
  lastName: 'Smith'
});

export const fullName = new Store(`${demoStore.state.firstName} ${demoStore.state.lastName}`);

demoStore.subscribe(() => {
  fullName.setState(() => `${demoStore.state.firstName} ${demoStore.state.lastName}`);
});

// ============================================================================
// Consolidated Exports
// ============================================================================

export const stores = {
  auth: authStore,
  clinic: clinicStore,
  patient: patientStore,
  appointment: appointmentStore,
  doctor: doctorStore,
  staff: staffStore,
  notification: notificationStore,
  growthRecord: growthRecordStore,
  immunization: immunizationStore,
  feedingLog: feedingLogStore,
  milestones: milestonesStore,
  vaccineSchedule: vaccineScheduleStore,
  prescription: prescriptionStore,
  vitalSigns: vitalSignsStore,
  service: serviceStore,
  payment: paymentStore,
  labTest: labTestStore,
  ui: uiStore
};

export const actions = {
  auth: authActions,
  clinic: clinicActions,
  patient: patientActions,
  appointment: appointmentActions,
  doctor: doctorActions,
  staff: staffActions,
  notification: notificationActions,
  growthRecord: growthRecordActions,
  immunization: immunizationActions,
  feedingLog: feedingLogActions,
  milestones: milestoneActions,
  vaccineSchedule: vaccineScheduleActions,
  prescription: prescriptionActions,
  vitalSigns: vitalSignsActions,
  service: serviceActions,
  payment: paymentActions,
  labTest: labTestActions,
  ui: uiActions
};

// Auth Selectors
export const selectAuthUser = (state: AuthState) => state.user;
export const selectIsAuthenticated = (state: AuthState) => state.isAuthenticated;
export const selectAuthLoading = (state: AuthState) => state.isLoading;

// Clinic Selectors
export const selectCurrentClinic = (state: ClinicState) => state.currentClinic;
export const selectClinics = (state: ClinicState) => state.clinics;
export const selectClinicLoading = (state: ClinicState) => state.isLoading;

// Patient Selectors
export const selectPatients = (state: PatientState) => state.patients;
export const selectCurrentPatient = (state: PatientState) => state.currentPatient;
export const selectPatientFilters = (state: PatientState) => state.filters;

// Helper: Get patient by ID
export const getPatientById = (id: string) => {
  const state = patientStore.state;
  return state.patients.find(p => p.id === id) || state.currentPatient;
};

// Growth Record Selectors
export const selectGrowthRecords = (state: GrowthRecordState) => state.records;
export const selectGrowthChartData = (state: GrowthRecordState) => state.chartData;
export const selectGrowthLoading = (state: GrowthRecordState) => state.isLoading;

// Helper: Get latest growth record
export const getLatestGrowthRecord = () => {
  const records = growthRecordStore.state.records;
  if (records.length === 0) return null;
  return records.reduce((latest, current) => (new Date(current.date) > new Date(latest.date) ? current : latest));
};

// Helper: Get growth records by patient
export const getGrowthRecordsByPatient = (patientId: string) => {
  return growthRecordStore.state.records.filter(r => r.patientId === patientId);
};

// Immunization Selectors
export const selectImmunizations = (state: ImmunizationState) => state.immunizations;
export const selectUpcomingVaccines = (state: ImmunizationState) => state.upcomingVaccines;

// Helper: Get immunizations by patient
export const getImmunizationsByPatient = (patientId: string) => {
  return immunizationStore.state.immunizations.filter(i => i.patientId === patientId);
};

// Helper: Get overdue immunizations
export const getOverdueImmunizations = () => {
  return immunizationStore.state.immunizations.filter(i => i.isOverDue);
};

// Helper: Get completion rate for a patient
export const getImmunizationCompletionRate = (patientId: string) => {
  const patientImmunizations = getImmunizationsByPatient(patientId);
  if (patientImmunizations.length === 0) return 0;
  const completed = patientImmunizations.filter(i => i.status === 'COMPLETED').length;
  return (completed / patientImmunizations.length) * 100;
};
