import axios from 'axios';

// Complaints
export const submitComplaint = (formData) =>
  axios.post('/api/complaints', formData, { headers: { 'Content-Type': 'multipart/form-data' } });

export const getMyComplaints = (params) => axios.get('/api/complaints/my', { params });
export const getGlobalFeed = (params) => axios.get('/api/complaints/feed', { params });
export const getAllComplaints = (params) => axios.get('/api/complaints', { params });
export const getComplaint = (id) => axios.get(`/api/complaints/${id}`);
export const updateComplaintStatus = (id, data) => axios.put(`/api/complaints/${id}/status`, data);
export const upvoteComplaint = (id) => axios.post(`/api/complaints/${id}/upvote`);
export const removeUpvote = (id) => axios.delete(`/api/complaints/${id}/upvote`);
export const deleteComplaint = (id) => axios.delete(`/api/complaints/${id}`);

// Predict
export const predictIssue = (formData) =>
  axios.post('/api/predict', formData, { headers: { 'Content-Type': 'multipart/form-data' } });

// Notifications
export const getNotifications = () => axios.get('/api/notifications');
export const markAllRead = () => axios.put('/api/notifications/read-all');
export const markRead = (id) => axios.put(`/api/notifications/${id}/read`);
export const deleteNotification = (id) => axios.delete(`/api/notifications/${id}`);

// Analytics
export const getAnalytics = () => axios.get('/api/analytics');
export const getMyStats = () => axios.get('/api/analytics/my');

// Admin
export const getAdminDashboard = () => axios.get('/api/admin/dashboard');
export const getAdminUsers = () => axios.get('/api/admin/users');
