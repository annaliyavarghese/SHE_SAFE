import api from "./axios";

export const fetchSafetyReports = (page = 1) => api.get(`/reports/?page=${page}`);
export const createSafetyReport = (payload) => api.post("/reports/", payload);
export const updateSafetyReport = (id, payload) =>
  api.patch(`/reports/${id}/`, payload);
export const deleteSafetyReport = (id) => api.delete(`/reports/${id}/`);