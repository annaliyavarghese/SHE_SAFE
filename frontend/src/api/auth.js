import api from "./axios";

export const registerUser = (payload) => api.post("/auth/register/", payload);
export const loginUser = (payload) => api.post("/auth/login/", payload);
export const logoutUser = (refresh) => api.post("/auth/logout/", { refresh });
export const fetchProfile = () => api.get("/auth/profile/");
export const updateProfile = (payload) => api.patch("/auth/profile/", payload);
export const updateUserLocation = (payload) =>
  api.post("/auth/profile/location/", payload);
export const changePassword = (payload) =>
  api.post("/auth/change-password/", payload);
export const fetchUserDashboard = () => api.get("/dashboard/");