import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    console.log('API Request:', config.method?.toUpperCase(), config.baseURL + config.url);
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    console.log('API Response:', response.status, response.data);
    return response;
  },
  (error) => {
    console.error('API Error:', error.message, error.response?.status, error.response?.data);
    if (error.response?.status === 401 && !error.config.url.includes('/login')) {
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API calls
export const authAPI = {
  register: (userData) => api.post('/auth/register', userData),
  login: (credentials) => api.post('/auth/login', credentials),
  getProfile: () => api.get('/auth/profile'),
  doctorLogin: (credentials) => api.post('/auth/doctor/login', credentials),
  doctorRegister: (userData) => api.post('/auth/doctor/register', userData),
};

// Doctors API calls
export const doctorsAPI = {
  getAll: () => api.get('/doctors'),
  getById: (doctorId) => api.get(`/doctors/${doctorId}`),
  getByDepartment: (department) => api.get(`/doctors/department/${encodeURIComponent(department)}`),
  getDepartments: () => api.get('/doctors/departments'),
  delete: (doctorId) => api.delete(`/doctors/${doctorId}`),
};

// Doctor Dashboard API calls
export const doctorAPI = {
  // Dashboard
  getDashboardStats: () => api.get('/doctor/dashboard/stats'),
  getTodayAppointments: () => api.get('/doctor/appointments/today'),
  
  // Appointments
  getAppointments: (params) => api.get('/doctor/appointments', { params }),
  updateAppointmentStatus: (appointmentId, status) => 
    api.put(`/doctor/appointments/${appointmentId}/status`, { status }),
  updateAppointmentNotes: (appointmentId, prescription, doctorNotes) => 
    api.put(`/doctor/appointments/${appointmentId}/notes`, { prescription, doctorNotes }),
  
  // Schedule
  getSchedule: () => api.get('/doctor/schedule'),
  updateSchedule: (scheduleData) => api.put('/doctor/schedule', scheduleData),
  
  // Patients
  getPatients: () => api.get('/doctor/patients'),
  getPatientById: (patientId) => api.get(`/doctor/patients/${patientId}`),
  getPatientHistory: (patientId) => api.get(`/doctor/patients/${patientId}/history`),
  
  // Profile
  getProfile: () => api.get('/doctor/profile'),
  updateProfile: (profileData) => api.put('/doctor/profile', profileData),
};

// Appointments API calls
export const appointmentsAPI = {
  getMyAppointments: () => api.get('/appointments/my-appointments'),
  getAvailableSlots: (doctorId, date) =>
    api.get('/appointments/available-slots', { params: { doctorId, date } }),
  create: (appointmentData) => api.post('/appointments', appointmentData),
  update: (appointmentId, updateData) =>
    api.put(`/appointments/${appointmentId}`, updateData),
  cancel: (appointmentId, reason) =>
    api.delete(`/appointments/${appointmentId}`, { data: { reason } }),
};

// Admin API calls
export const adminAPI = {
  getPending: () => api.get('/admin/pending'),
  approve: (doctorId) => api.post(`/admin/approve/${doctorId}`),
  reject: (doctorId, reason) => api.post(`/admin/reject/${doctorId}`, { reason }),
  getStats: () => api.get('/admin/stats'),
};

// Messages API calls
export const messagesAPI = {
  send: (recipientId, message) => api.post('/messages', { recipientId, message }),
  get: () => api.get('/messages'),
};

export default api;
