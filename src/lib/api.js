import axios from 'axios';

const publicApiUrl = 'https://lebux-api.onrender.com';
const apiUrl = process.env.REACT_APP_API_URL || (
  window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:3001'
    : publicApiUrl
);

const api = axios.create({
  baseURL: apiUrl,
  timeout: 30000,
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem('lebux_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  res => res,
  err => {
    const requestUrl = err.config?.url || '';
    const isAuthAttempt = requestUrl.includes('/api/auth/login') || requestUrl.includes('/api/auth/register');

    if (err.response?.status === 401 && !isAuthAttempt) {
      localStorage.removeItem('lebux_token');
      localStorage.removeItem('lebux_user');
    }
    return Promise.reject(err);
  }
);

// Auth
export const authAPI = {
  register: (data) => api.post('/api/auth/register', data),
  login: (data) => api.post('/api/auth/login', data),
  forgotPassword: (data) => api.post('/api/auth/forgot', data),
  resetPassword: (data) => api.post('/api/auth/reset', data),
  changePassword: async (data) => {
    const response = await api.patch('/api/auth/password', data);
    if (response.data?.token) localStorage.setItem('lebux_token', response.data.token);
    return response;
  },
  updateProfile: (data) => api.patch(`${api.defaults.baseURL.replace(/\/$/, '')}/api/auth/profile`, data),
};

// Barbershops
export const barbershopsAPI = {
  getAll: (params, signal) => api.get('/api/barbershops', { params, signal }),
  getById: (id) => api.get(`/api/barbershops/${id}`),
  getAvailability: (id, date, serviceId, signal) =>
    api.get(`/api/barbershops/${id}/availability`, { params: { date, service_id: serviceId }, signal }),
};

// Appointments
export const appointmentsAPI = {
  create: (data) => api.post('/api/appointments', data),
  getMyAppointments: () => api.get('/api/appointments'),
  cancel: (id) => api.patch(`/api/appointments/${id}/cancel`),
};

export default api;
