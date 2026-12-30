import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { store } from '../store';
import { updateToken, logout } from '../store/slices/authSlice';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  timeout: 30_000,
});

// Request interceptor – attach access token
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = store.getState().auth.accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response interceptor – refresh token on 401
let isRefreshing = false;
let refreshQueue: Array<(token: string) => void> = [];

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;

      if (isRefreshing) {
        return new Promise((resolve) => {
          refreshQueue.push((token) => {
            original.headers.Authorization = `Bearer ${token}`;
            resolve(api(original));
          });
        });
      }

      isRefreshing = true;

      try {
        const { data } = await axios.post('/api/auth/refresh', {}, { withCredentials: true });
        const newToken = data.data.accessToken;
        store.dispatch(updateToken(newToken));
        refreshQueue.forEach((cb) => cb(newToken));
        refreshQueue = [];
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      } catch {
        store.dispatch(logout());
        window.location.href = '/login';
        return Promise.reject(error);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;

// ─── API service helpers ───────────────────────────────────────────────────────

export const authApi = {
  register: (data: { name: string; email: string; password: string }) =>
    api.post('/auth/register', data),
  login: (data: { email: string; password: string }) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token: string, password: string) =>
    api.post('/auth/reset-password', { token, password }),
  verifyEmail: (token: string) => api.post('/auth/verify-email', { token }),
  updateProfile: (data: { name?: string; avatar?: string }) => api.patch('/auth/profile', data),
};

export const projectApi = {
  getAll: (params?: Record<string, unknown>) => api.get('/projects', { params }),
  getDashboard: () => api.get('/projects/dashboard'),
  getOne: (id: string) => api.get(`/projects/${id}`),
  create: (data: Record<string, unknown>) => api.post('/projects', data),
  update: (id: string, data: Record<string, unknown>) => api.put(`/projects/${id}`, data),
  delete: (id: string) => api.delete(`/projects/${id}`),
  archive: (id: string) => api.patch(`/projects/${id}/archive`),
  getStats: (id: string) => api.get(`/projects/${id}/stats`),
};

export const scanApi = {
  uploadAndScan: (formData: FormData) =>
    api.post('/scans/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getAll: (params?: Record<string, unknown>) => api.get('/scans', { params }),
  getOne: (id: string, params?: Record<string, unknown>) => api.get(`/scans/${id}`, { params }),
  resolveIssue: (issueId: string) => api.patch(`/scans/issues/${issueId}/resolve`),
};

export const reportApi = {
  generate: (scanId: string) => api.post(`/reports/generate/${scanId}`),
  getAll: (params?: Record<string, unknown>) => api.get('/reports', { params }),
};

export const notificationApi = {
  getAll: (params?: Record<string, unknown>) => api.get('/notifications', { params }),
  markRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
};

export const adminApi = {
  getAnalytics: () => api.get('/admin/analytics'),
  getUsers: (params?: Record<string, unknown>) => api.get('/admin/users', { params }),
  updateUserRole: (id: string, role: string) => api.patch(`/admin/users/${id}/role`, { role }),
  toggleUserActive: (id: string) => api.patch(`/admin/users/${id}/toggle-active`),
  getScans: () => api.get('/admin/scans'),
};

export const chatApi = {
  sendMessage: (scanId: string, message: string, history: Array<{ role: string; content: string }>) =>
    api.post(`/chat/${scanId}`, { message, history }),
};

export const repoApi = {
  getGithubRepos: () => api.get('/repositories/github/repos'),
  getBranches: (owner: string, repo: string) =>
    api.get(`/repositories/github/repos/${owner}/${repo}/branches`),
  connectRepo: (projectId: string, githubRepo: Record<string, unknown>) =>
    api.post('/repositories/connect', { projectId, githubRepo }),
};
