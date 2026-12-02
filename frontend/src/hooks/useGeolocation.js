import { useCallback, useEffect, useRef, useState } from "react";
import { reverseGeocode } from "../api/services";

export function useGeolocation({ autoFetch = false } = {}) {
  const [coords, setCoords] = useState(null);
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [watching, setWatching] = useState(false);
  const [error, setError] = useState("");
  const watchIdRef = useRef(null);

  const resolveAddress = useCallback(async (lat, lng) => {
    try {
      const res = await reverseGeocode(lat, lng);
      if (res.data?.display_name) {
        setAddress(res.data.display_name);
        return res.data.display_name;
      }
    } catch {
      // Optional reverse-geocode enhancement
    }
    return "";
  }, []);

  const fetchCurrentLocation = useCallback(
    (withAddress = true) =>
      new Promise((resolve) => {
        if (!navigator.geolocation) {
          const msg = "Geolocation is not supported by your browser.";
          setError(msg);
          resolve(null);
          return;
        }
        setLoading(true);
        setError("");
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const next = {
              latitude: Number(position.coords.latitude.toFixed(6)),
              longitude: Number(position.coords.longitude.toFixed(6)),
              accuracy: Math.round(position.coords.accuracy),
              timestamp: new Date(position.timestamp).toISOString(),
            };
            setCoords(next);
            setLoading(false);
            let resolvedAddr = "";
            if (withAddress) {
              resolvedAddr = await resolveAddress(next.latitude, next.longitude);
            }
            resolve({ ...next, address: resolvedAddr });
          },
          (geoErr) => {
            const msg =
              geoErr.code === 1
                ? "Location access was denied. Please enable GPS/location permission in your browser."
                : geoErr.code === 2
                ? "Location information is currently unavailable."
                : "Timed out while fetching your location.";
            setError(msg);
            setLoading(false);
            resolve(null);
          },
          { enableHighAccuracy: true, timeout: 12000, maximumAge: 10000 }
        );
      }),
    [resolveAddress]
  );

  const startWatching = useCallback(() => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }
    if (watchIdRef.current !== null) return;
    setError("");
    setWatching(true);
    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        setCoords({
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
          accuracy: Math.round(position.coords.accuracy),
          timestamp: new Date(position.timestamp).toISOString(),
        });
      },
      (geoErr) => {
        setError(geoErr.message || "Unable to watch live location.");
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
    );
  }, []);

  const stopWatching = useCallback(() => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setWatching(false);
  }, []);

  useEffect(() => {
    if (autoFetch) fetchCurrentLocation(true);
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [autoFetch, fetchCurrentLocation]);

  return {
    coords,
    address,
    loading,
    watching,
    error,
    fetchCurrentLocation,
    startWatching,
    stopWatching,
    resolveAddress,
  };
}