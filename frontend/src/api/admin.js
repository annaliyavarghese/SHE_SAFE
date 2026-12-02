import api from "./axios";

export const fetchAdminDashboard = () => api.get("/admin/dashboard/");
export const fetchAdminUsers = (params = {}) =>
  api.get("/auth/admin/users/", { params });
export const updateAdminUser = (id, payload) =>
  api.patch(`/auth/admin/users/${id}/`, payload);
export const deleteAdminUser = (id) =>
  api.delete(`/auth/admin/users/${id}/`);

export const fetchAdminSOSAlerts = (params = {}) =>
  api.get("/admin/sos/", { params });
export const updateAdminSOSAlert = (id, payload) =>
  api.patch(`/admin/sos/${id}/`, payload);

export const fetchAdminSafetyReports = (params = {}) =>
  api.get("/admin/reports/", { params });
export const updateAdminSafetyReport = (id, payload) =>
  api.patch(`/admin/reports/${id}/`, payload);
export const deleteAdminSafetyReport = (id) =>
  api.delete(`/admin/reports/${id}/`);