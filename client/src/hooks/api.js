import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export const axiosInstance = axios.create({ baseURL: API_URL });

axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Complaints
export const submitComplaint = (formData) =>
  axiosInstance.post('/api/complaints', formData, { headers: { 'Content-Type': 'multipart/form-data' } });

export const getMyComplaints = (params) => axiosInstance.get('/api/complaints/my', { params });
export const getGlobalFeed = (params) => axiosInstance.get('/api/complaints/feed', { params });
export const getAllComplaints = (params) => axiosInstance.get('/api/complaints', { params });
export const getComplaint = (id) => axiosInstance.get(`/api/complaints/${id}`);
export const updateComplaintStatus = (id, data) => axiosInstance.put(`/api/complaints/${id}/status`, data);
export const upvoteComplaint = (id) => axiosInstance.post(`/api/complaints/${id}/upvote`);
export const removeUpvote = (id) => axiosInstance.delete(`/api/complaints/${id}/upvote`);
export const verifyComplaint = (id, data) => axiosInstance.post(`/api/complaints/${id}/verify`, data);
export const deleteComplaint = (id) => axiosInstance.delete(`/api/complaints/${id}`);

// Predict
export const predictIssue = (formData) =>
  axiosInstance.post('/api/predict', formData, { headers: { 'Content-Type': 'multipart/form-data' } });

// Notifications
export const getNotifications = () => axiosInstance.get('/api/notifications');
export const markAllRead = () => axiosInstance.put('/api/notifications/read-all');
export const markRead = (id) => axiosInstance.put(`/api/notifications/${id}/read`);
export const deleteNotification = (id) => axiosInstance.delete(`/api/notifications/${id}`);

// Analytics
export const getAnalytics = () => axiosInstance.get('/api/analytics');
export const getMyStats = () => axiosInstance.get('/api/analytics/my');

// Admin
export const getAdminDashboard = () => axiosInstance.get('/api/admin/dashboard');
export const getAdminUsers = () => axiosInstance.get('/api/admin/users');
