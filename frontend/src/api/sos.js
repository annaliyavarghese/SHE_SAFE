import api from "./axios";

export const fetchSOSAlerts = (page = 1) => api.get(`/sos/?page=${page}`);
export const triggerSOSAlert = (payload) => api.post("/sos/", payload);
export const updateSOSStatus = (id, status) =>
  api.patch(`/sos/${id}/`, { status });
export const dispatchEmergencySMS = (payload) =>
  api.post("/sos/send-sms/", payload);