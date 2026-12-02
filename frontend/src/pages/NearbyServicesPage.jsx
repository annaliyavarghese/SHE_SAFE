import { useCallback, useEffect, useState } from "react";
import { Bus, ExternalLink, Hospital, MapPin, PhoneCall, RefreshCw, Shield } from "lucide-react";
import { extractErrorMessage } from "../api/axios";
import { fetchNearbyServices } from "../api/services";
import { useGeolocation } from "../hooks/useGeolocation";

const SERVICE_TABS = [
  { key: "hospital", label: "Nearby Hospitals", icon: Hospital },
  { key: "police", label: "Nearby Police Stations", icon: Shield },
  { key: "bus_stop", label: "Nearby Bus Stops", icon: Bus },
];

export default function NearbyServicesPage() {
  const { coords, error: geoError, loading: geoLoading, fetchCurrentLocation } = useGeolocation({ autoFetch: true });

  const [category, setCategory] = useState("hospital");
  const [radius, setRadius] = useState(5000);
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const searchPlaces = useCallback(async () => {
    if (!coords) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetchNearbyServices(category, coords.latitude, coords.longitude, radius);
      setPlaces(res.data?.results || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Could not fetch nearby services from OpenStreetMap."));
      setPlaces([]);
    } finally {
      setLoading(false);
    }
  }, [category, coords, radius]);

  useEffect(() => {
    if (coords) searchPlaces();
  }, [coords, searchPlaces]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Nearby Emergency Services</h1>
          <p className="page-subtitle">Find real nearby hospitals, police stations, and bus stops around your live GPS coordinates.</p>
        </div>
        <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
          <select className="form-control" style={{ width: "auto" }} value={radius} onChange={(e) => setRadius(Number(e.target.value))}>
            <option value={2000}>Within 2 km</option>
            <option value={5000}>Within 5 km</option>
            <option value={10000}>Within 10 km</option>
            <option value={15000}>Within 15 km</option>
          </select>
          <button type="button" className="btn btn-secondary" onClick={() => fetchCurrentLocation(false)} disabled={geoLoading || loading}>
            <RefreshCw size={15} /> Refresh GPS
          </button>
        </div>
      </div>

      <div className="tabs">
        {SERVICE_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button key={tab.key} type="button" className={`tab-btn ${category === tab.key ? "active" : ""}`} onClick={() => setCategory(tab.key)}>
              <Icon size={16} /> {tab.label}
            </button>
          );
        })}
      </div>

      {geoError && <div className="alert alert-error">{geoError}</div>}
      {error && (
        <div className="alert alert-error">
          {error}{" "}
          <button type="button" className="btn btn-secondary btn-sm" style={{ marginLeft: "10px" }} onClick={searchPlaces}>Retry</button>
        </div>
      )}

      {coords && (
        <div className="alert alert-info">
          <MapPin size={15} style={{ verticalAlign: "middle", marginRight: "6px" }} />
          Searching around <strong>{coords.latitude}, {coords.longitude}</strong> (radius {(radius / 1000).toFixed(0)} km)
        </div>
      )}

      {loading || geoLoading ? (
        <div className="card"><p style={{ color: "var(--text-muted)" }}>Searching OpenStreetMap for nearby locations...</p></div>
      ) : places.length === 0 ? (
        <div className="card">
          <p style={{ color: "var(--text-muted)" }}>
            {coords ? "No places found within this radius. Try expanding the search radius." : "Enable GPS location access to search nearby emergency services."}
          </p>
        </div>
      ) : (
        <div className="grid-3">
          {places.map((place) => (
            <div key={place.id} className="card">
              <div className="card-header" style={{ marginBottom: "8px" }}>
                <h3 style={{ fontSize: "1rem", fontWeight: 700, color: "var(--burgundy-950)" }}>{place.name}</h3>
                <span className="badge badge-rose">{place.distance_km} km</span>
              </div>
              <p style={{ fontSize: "0.86rem", color: "var(--text-muted)", marginBottom: "12px" }}>
                {place.address || `Coordinates: ${place.latitude}, ${place.longitude}`}
              </p>
              {place.opening_hours && (
                <p style={{ fontSize: "0.82rem", color: "var(--burgundy-800)", marginBottom: "10px" }}>Hours: {place.opening_hours}</p>
              )}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                <a href={place.maps_url} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">
                  <ExternalLink size={14} /> Directions
                </a>
                {place.phone && (
                  <a href={`tel:${place.phone}`} className="btn btn-secondary btn-sm">
                    <PhoneCall size={14} /> Call
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}