import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle, CheckCircle2, Compass, MapPin, MessageSquare, PhoneCall, Siren, Users,
} from "lucide-react";
import { fetchUserDashboard } from "../api/auth";
import { extractErrorMessage } from "../api/axios";
import { updateSOSStatus } from "../api/sos";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { useGeolocation } from "../hooks/useGeolocation";

export default function DashboardPage() {
  const { user, setSosModalOpen } = useAuth();
  const { coords, address, loading: geoLoading, fetchCurrentLocation } = useGeolocation({ autoFetch: true });

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchUserDashboard();
      setDashboard(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load dashboard."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleResolveSOS = async (alertId) => {
    try {
      await updateSOSStatus(alertId, "resolved");
      setFeedback(`SOS Alert #${alertId} marked as resolved.`);
      loadDashboard();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to update SOS alert status."));
    }
  };

  const counts = dashboard?.counts || {
    emergency_contacts: 0, total_sos_alerts: 0, active_sos_alerts: 0, safety_reports: 0, pending_reports: 0,
  };
  const contacts = dashboard?.recent_contacts || [];
  const alerts = dashboard?.recent_alerts || [];
  const reports = dashboard?.recent_reports || [];

  const buildQuickSmsHref = () => {
    const phones = contacts.map((c) => c.phone_number).join(",");
    const loc = coords ? `https://www.google.com/maps?q=${coords.latitude},${coords.longitude}` : "Location unavailable";
    const body = encodeURIComponent(`SOS from ${user?.full_name || "SheSafe User"}: I need help. My location: ${loc}`);
    return `sms:${phones}?body=${body}`;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back, {user?.full_name || user?.username}</h1>
          <p className="page-subtitle">
            Your personal safety command center — monitor contacts, location, SOS alerts, and nearby services.
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <button type="button" className="btn btn-primary" onClick={() => setSosModalOpen(true)}>
            <Siren size={18} /> Trigger SOS Alert
          </button>
          <Link to="/nearby" className="btn btn-secondary">
            <Compass size={17} /> Nearby Help
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      <div className="grid-4" style={{ marginBottom: "22px" }}>
        <div className="stat-card">
          <div><div className="stat-value">{counts.emergency_contacts}</div><div className="stat-label">Emergency Contacts</div></div>
          <div className="stat-icon"><Users size={22} /></div>
        </div>
        <div className="stat-card">
          <div><div className="stat-value">{counts.active_sos_alerts}</div><div className="stat-label">Active SOS Alerts</div></div>
          <div className="stat-icon"><Siren size={22} /></div>
        </div>
        <div className="stat-card">
          <div><div className="stat-value">{counts.total_sos_alerts}</div><div className="stat-label">Total SOS History</div></div>
          <div className="stat-icon"><PhoneCall size={22} /></div>
        </div>
        <div className="stat-card">
          <div><div className="stat-value">{counts.safety_reports}</div><div className="stat-label">Safety Reports</div></div>
          <div className="stat-icon"><AlertTriangle size={22} /></div>
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: "22px" }}>
        <div className="card">
          <div className="card-header">
            <h2 className="card-title"><MapPin size={19} color="var(--rose-600)" /> Current Location Status</h2>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => fetchCurrentLocation(true)} disabled={geoLoading}>
              {geoLoading ? "Locating..." : "Refresh GPS"}
            </button>
          </div>
          {coords ? (
            <div>
              <p style={{ fontWeight: 700, color: "var(--burgundy-950)" }}>Lat: {coords.latitude}, Lng: {coords.longitude}</p>
              <p style={{ fontSize: "0.88rem", color: "var(--text-muted)", margin: "6px 0 14px" }}>
                {address || "GPS coordinates captured. Accuracy: ±" + coords.accuracy + "m"}
              </p>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <a href={`https://www.google.com/maps?q=${coords.latitude},${coords.longitude}`} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                  Open in Google Maps
                </a>
                <Link to="/location" className="btn btn-primary btn-sm">Live Tracking View</Link>
              </div>
            </div>
          ) : (
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)" }}>
              Click &ldquo;Refresh GPS&rdquo; or allow browser location access to track and share your live coordinates.
            </p>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title"><PhoneCall size={19} color="var(--rose-600)" /> Quick Emergency Actions</h2>
            <Link to="/contacts" className="btn btn-secondary btn-sm">Manage Contacts</Link>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginBottom: "14px" }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setSosModalOpen(true)}>
              <Siren size={15} /> Open SOS Panel
            </button>
            {contacts.length > 0 && (
              <a href={buildQuickSmsHref()} className="btn btn-secondary btn-sm">
                <MessageSquare size={15} /> SMS All Saved Contacts
              </a>
            )}
            <Link to="/reports" className="btn btn-secondary btn-sm">
              <AlertTriangle size={15} /> Report Safety Issue
            </Link>
          </div>
          {contacts.length === 0 ? (
            <p style={{ fontSize: "0.88rem", color: "var(--text-muted)" }}>
              No emergency contacts added yet. Add trusted family or friends for instant calls and SMS alerts.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {contacts.slice(0, 3).map((c) => (
                <div key={c.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", borderRadius: "8px", background: "var(--rose-50)", border: "1px solid var(--border-soft)" }}>
                  <div>
                    <strong style={{ fontSize: "0.9rem" }}>{c.name}</strong>{" "}
                    <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>({c.phone_number})</span>
                  </div>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <a href={`tel:${c.phone_number}`} className="btn btn-primary btn-sm">Call</a>
                    <a href={`sms:${c.phone_number}`} className="btn btn-secondary btn-sm">SMS</a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent SOS Alerts</h2>
            <button type="button" className="btn btn-secondary btn-sm" onClick={loadDashboard} disabled={loading}>Refresh</button>
          </div>
          {alerts.length === 0 ? (
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)" }}>No SOS alerts recorded yet.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {alerts.map((alert) => (
                <div key={alert.id} style={{ padding: "12px", borderRadius: "10px", border: "1px solid var(--border-soft)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                    <strong>SOS #{alert.id}</strong>
                    <StatusBadge value={alert.status} />
                  </div>
                  <p style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>{alert.message}</p>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "8px", fontSize: "0.8rem", color: "var(--text-muted)" }}>
                    <span>{new Date(alert.created_at).toLocaleString()}</span>
                    {alert.status === "active" && (
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleResolveSOS(alert.id)}>
                        <CheckCircle2 size={14} /> Mark Safe / Resolved
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Safety Reports</h2>
            <Link to="/reports" className="btn btn-secondary btn-sm">View All</Link>
          </div>
          {reports.length === 0 ? (
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)" }}>You haven&apos;t submitted any safety reports yet.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {reports.map((report) => (
                <div key={report.id} style={{ padding: "12px", borderRadius: "10px", border: "1px solid var(--border-soft)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                    <strong style={{ fontSize: "0.94rem" }}>{report.title}</strong>
                    <StatusBadge value={report.status} />
                  </div>
                  <p style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}>
                    {report.location_name} • Severity: <strong>{report.severity}</strong>
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}