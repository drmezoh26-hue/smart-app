import { Store } from '@tanstack/store';

import type { Appointment, Doctor, Patient } from '../types/interfaces';

interface AppointmentWithDetails extends Appointment {
  patient?: Patient;
  doctor?: Doctor;
}

interface AppointmentState {
  appointments: AppointmentWithDetails[];
  selectedAppointment: AppointmentWithDetails | null;
  isLoading: boolean;
  error: string | null;
  filters: {
    status?: string;
    date?: Date;
    patientId?: string;
    doctorId?: string;
  };
  pagination: {
    page: number;
    pageSize: number;
    total: number;
  };
}

const initialState: AppointmentState = {
  appointments: [],
  selectedAppointment: null,
  isLoading: false,
  error: null,
  filters: {},
  pagination: {
    page: 1,
    pageSize: 10,
    total: 0
  }
};

export const appointmentStore = new Store<AppointmentState>(initialState);

// Actions
export const setAppointments = (appointments: AppointmentWithDetails[]) => {
  appointmentStore.setState(state => ({
    ...state,
    appointments
  }));
};

export const setSelectedAppointment = (appointment: AppointmentWithDetails | null) => {
  appointmentStore.setState(state => ({
    ...state,
    selectedAppointment: appointment
  }));
};

export const setLoading = (isLoading: boolean) => {
  appointmentStore.setState(state => ({
    ...state,
    isLoading
  }));
};

export const setError = (error: string | null) => {
  appointmentStore.setState(state => ({
    ...state,
    error
  }));
};

export const setFilters = (filters: Partial<AppointmentState['filters']>) => {
  appointmentStore.setState(state => ({
    ...state,
    filters: { ...state.filters, ...filters }
  }));
};

export const setPagination = (pagination: Partial<AppointmentState['pagination']>) => {
  appointmentStore.setState(state => ({
    ...state,
    pagination: { ...state.pagination, ...pagination }
  }));
};

export const updateAppointmentInStore = (id: string, updates: Partial<Appointment>) => {
  appointmentStore.setState(state => ({
    ...state,
    appointments: state.appointments.map(app => (app.id === id ? { ...app, ...updates } : app)),
    selectedAppointment:
      state.selectedAppointment?.id === id ? { ...state.selectedAppointment, ...updates } : state.selectedAppointment
  }));
};

// Selectors
export const useAppointmentStore = () => {
  const state = appointmentStore.state;
  return {
    ...state,
    setAppointments,
    setSelectedAppointment,
    setLoading,
    setError,
    setFilters,
    setPagination,
    updateAppointmentInStore
  };
};
