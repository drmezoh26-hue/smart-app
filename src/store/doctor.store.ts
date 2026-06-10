import { Store } from '@tanstack/store';

import type { Appointment, Doctor, Rating, WorkingDays } from '../types/interfaces';

interface DoctorWithDetails extends Doctor {
  workingDays?: WorkingDays[];
  appointments?: Appointment[];
  ratings?: Rating[];
}

interface DoctorState {
  doctors: DoctorWithDetails[];
  selectedDoctor: DoctorWithDetails | null;
  isLoading: boolean;
  error: string | null;
  filters: {
    search?: string;
    specialization?: string;
    availabilityStatus?: 'Available' | 'Busy' | 'On Leave';
  };
  pagination: {
    page: number;
    limit: number;
    totalRecords: number;
    totalPages: number;
  };
}

const initialState: DoctorState = {
  doctors: [],
  selectedDoctor: null,
  isLoading: false,
  error: null,
  filters: {
    search: ''
  },
  pagination: {
    page: 1,
    limit: 10,
    totalRecords: 0,
    totalPages: 0
  }
};

export const doctorStore = new Store<DoctorState>(initialState);

// Actions
export const setDoctors = (doctors: DoctorWithDetails[]) => {
  doctorStore.setState(state => ({
    ...state,
    doctors
  }));
};

export const setSelectedDoctor = (doctor: DoctorWithDetails | null) => {
  doctorStore.setState(state => ({
    ...state,
    selectedDoctor: doctor
  }));
};

export const setLoading = (isLoading: boolean) => {
  doctorStore.setState(state => ({
    ...state,
    isLoading
  }));
};

export const setError = (error: string | null) => {
  doctorStore.setState(state => ({
    ...state,
    error
  }));
};

export const setFilters = (filters: Partial<DoctorState['filters']>) => {
  doctorStore.setState(state => ({
    ...state,
    filters: { ...state.filters, ...filters },
    pagination: { ...state.pagination, page: 1 } // Reset to first page on filter change
  }));
};

export const setPagination = (pagination: Partial<DoctorState['pagination']>) => {
  doctorStore.setState(state => ({
    ...state,
    pagination: { ...state.pagination, ...pagination }
  }));
};

export const updateDoctorInStore = (id: string, updates: Partial<Doctor>) => {
  doctorStore.setState(state => ({
    ...state,
    doctors: state.doctors.map(doc => (doc.id === id ? { ...doc, ...updates } : doc)),
    selectedDoctor: state.selectedDoctor?.id === id ? { ...state.selectedDoctor, ...updates } : state.selectedDoctor
  }));
};

// Selectors / Hook-like helper
export const useDoctorStore = () => {
  return doctorStore.state;
};
