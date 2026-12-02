import api from "./axios";

export const fetchNearbyServices = (category, lat, lng, radius = 5000) =>
  api.get("/services/nearby/", {
    params: { category, lat, lng, radius },
  });

export const reverseGeocode = (lat, lng) =>
  api.get("/services/reverse-geocode/", {
    params: { lat, lng },
  });