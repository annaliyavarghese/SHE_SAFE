import { useEffect, useState } from "react";
import { Copy, ExternalLink, MapPin, MessageSquare, Navigation, Radio, Save } from "lucide-react";
import { updateUserLocation } from "../api/auth";
import { extractErrorMessage } from "../api/axios";
import { fetchContacts } from "../api/contacts";
import { useAuth } from "../context/AuthContext";
import { useGeolocation } from "../hooks/useGeolocation";

export default function LocationPage() {
  const { user, setUser } = useAuth();
  const { coords, address, loading, watching, error: geoError, fetchCurrentLocation, startWatching, stopWatching } =
    useGeolocation({ autoFetch: true });

  const [contacts, setContacts] = useState([]);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchContacts().then((res) => setContacts(res.data || [])).catch(() => setContacts([]));
  }, []);

  const mapsLink = coords ? `https://www.google.com/maps?q=${coords.latitude},${coords.longitude}` : "";
  const osmEmbedUrl = coords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${coords.longitude - 0.01}%2C${coords.latitude - 0.01}%2C${coords.longitude + 0.01}%2C${coords.latitude + 0.01}&layer=mapnik&marker=${coords.latitude}%2C${coords.longitude}`
    : "";

  const handleSaveLocation = async () => {
    if (!coords) return;
    setSaving(true);
    setError("");
    setStatusMsg("");
    try {
      const res = await updateUserLocation({ latitude: coords.latitude, longitude: coords.longitude });
      setUser(res.data);
      setStatusMsg("Your current GPS location has been saved to your profile.");
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to save location."));
    } finally {
      setSaving(false);
    }
  };

  const handleCopyLink = async () => {
    if (!mapsLink) return;
    try {
      await navigator.clipboard.writeText(mapsLink);
      setStatusMsg("Google Maps location link copied to clipboard.");
    } catch {
      setError("Could not copy automatically. Please copy the link manually.");
    }
  };

  const shareSmsHref = () => {
    const recipients = contacts.map((c) => c.phone_number).join(",");
    const text = `Sharing my live location from SheSafe: ${mapsLink}${address ? ` (${address})` : ""}`;
    return `sms:${recipients}?body=${encodeURIComponent(text)}`;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Live Location Tracking</h1>
          <p className="page-subtitle">Track your real-time GPS coordinates via the browser Geolocation API and share them with trusted contacts.</p>
        </div>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button type="button" className="btn btn-secondary" onClick={() => fetchCurrentLocation(true)} disabled={loading}>
            <Navigation size={16} /> {loading ? "Detecting..." : "Detect Location"}
          </button>
          <button type="button" className={`btn ${watching ? "btn-danger" : "btn-primary"}`} onClick={watching ? stopWatching : startWatching}>
            <Radio size={16} /> {watching ? "Stop Live Tracking" : "Start Live Tracking"}
          </button>
        </div>
      </div>

      {geoError && <div className="alert alert-error">{geoError}</div>}
      {error && <div className="alert alert-error">{error}</div>}
      {statusMsg && <div className="alert alert-success">{statusMsg}</div>}

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title"><MapPin size={19} color="var(--rose-600)" /> GPS Coordinates &amp; Sharing</h2>
            {watching && <span className="badge badge-danger">Live Watching</span>}
          </div>

          {coords ? (
            <div>
              <div style={{ padding: "14px", borderRadius: "10px", background: "var(--rose-50)", border: "1px solid var(--border-soft)", marginBottom: "16px" }}>
                <div style={{ fontSize: "0.9rem", color: "var(--text-muted)" }}>Coordinates</div>
                <div style={{ fontSize: "1.2rem", fontWeight: 800, color: "var(--burgundy-950)" }}>{coords.latitude}, {coords.longitude}</div>
                <div style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}>Accuracy: ±{coords.accuracy} meters • Updated {new Date(coords.timestamp).toLocaleTimeString()}</div>
                {address && <div style={{ marginTop: "8px", fontSize: "0.9rem" }}><strong>Resolved Address:</strong> {address}</div>}
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleSaveLocation} disabled={saving}>
                  <Save size={15} /> {saving ? "Saving..." : "Save to Profile"}
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleCopyLink}>
                  <Copy size={15} /> Copy Map Link
                </button>
                <a href={mapsLink} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                  <ExternalLink size={15} /> Open Google Maps
                </a>
                {contacts.length > 0 && (
                  <a href={shareSmsHref()} className="btn btn-secondary btn-sm">
                    <MessageSquare size={15} /> Share via SMS ({contacts.length})
                  </a>
                )}
              </div>

              {user?.last_location_updated_at && (
                <p style={{ marginTop: "14px", fontSize: "0.84rem", color: "var(--text-muted)" }}>
                  Last saved to server: {user.last_known_lat}, {user.last_known_lng} ({new Date(user.last_location_updated_at).toLocaleString()})
                </p>
              )}
            </div>
          ) : (
            <p style={{ color: "var(--text-muted)" }}>Waiting for GPS fix. Please allow location access in your browser.</p>
          )}
        </div>

        <div className="card">
          <div className="card-header"><h2 className="card-title">Live Map Preview</h2></div>
          {osmEmbedUrl ? (
            <iframe title="Current Location Map" src={osmEmbedUrl} style={{ width: "100%", height: "340px", border: "1px solid var(--border-soft)", borderRadius: "10px" }} />
          ) : (
            <div style={{ height: "340px", display: "grid", placeItems: "center", background: "var(--rose-50)", borderRadius: "10px", color: "var(--text-muted)" }}>
              Map preview will appear once GPS coordinates are acquired.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}