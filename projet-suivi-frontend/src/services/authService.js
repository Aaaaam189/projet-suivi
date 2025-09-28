import api from './api';

const authService = {
  login: async (email, password) => {
    const response = await api.post('/auth/login', { email, password });
    const { token } = response.data;
    localStorage.setItem('token', token);
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    const userRes = await api.get('/users/me');
    const user = userRes.data;
    localStorage.setItem('role', user.role);
    localStorage.setItem('userId', user.id);
    localStorage.setItem('user', JSON.stringify(user));
    return { token, user, role: user.role };
  },

  signup: async (userData) => {
    const response = await api.post('/auth/signup', userData);
    return response.data;
  },

  verifyEmail: async (email, verificationCode) => {
    const response = await api.post('/auth/verify', { email, verificationCode });
    return response.data;
  },

  resendVerificationCode: async (email) => {
    const response = await api.post('/auth/resend', null, { params: { email } });
    return response.data;
  },

  forgotPassword: async (email) => {
    const response = await api.post('/auth/forgot_password', null, { params: { email } });
    return response.data;
  },

  resetPassword: async (token, password) => {
    const response = await api.post('/auth/reset_password', { password }, { params: { token } });
    return response.data;
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('userId');
    localStorage.removeItem('user');
    delete api.defaults.headers.common['Authorization'];
  },

  getCurrentUser: async () => {
    const response = await api.get('/users/me');
    return response.data;
  },

  isAuthenticated: () => {
    return !!localStorage.getItem('token');
  },

  getRole: () => {
    return localStorage.getItem('role');
  },
};

export const { login, signup, verifyEmail, resendVerificationCode, forgotPassword, resetPassword, logout, getCurrentUser, isAuthenticated, getRole } = authService;
export default authService;
