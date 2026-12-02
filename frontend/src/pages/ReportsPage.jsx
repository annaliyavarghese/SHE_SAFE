import { useEffect, useState } from "react";
import { AlertTriangle, MapPin, Send, Trash2 } from "lucide-react";
import { extractErrorMessage } from "../api/axios";
import { createSafetyReport, deleteSafetyReport, fetchSafetyReports } from "../api/reports";
import StatusBadge from "../components/StatusBadge";
import { useGeolocation } from "../hooks/useGeolocation";

const INITIAL_REPORT = {
  title: "", category: "unsafe_area", severity: "medium",
  location_name: "", description: "", latitude: "", longitude: "",
};

export default function ReportsPage() {
  const { fetchCurrentLocation, loading: geoLoading } = useGeolocation();
  const [reports, setReports] = useState([]);
  const [form, setForm] = useState(INITIAL_REPORT);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadReports = async () => {
    setLoading(true);
    try {
      const res = await fetchSafetyReports();
      setReports(res.data?.results || res.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load safety reports."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadReports(); }, []);

  const handleAttachCurrentLocation = async () => {
    const loc = await fetchCurrentLocation(true);
    if (loc) {
      setForm((prev) => ({
        ...prev,
        latitude: String(loc.latitude),
        longitude: String(loc.longitude),
        location_name: prev.location_name || loc.address || `${loc.latitude}, ${loc.longitude}`,
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      await createSafetyReport({
        ...form,
        latitude: form.latitude ? Number(form.latitude) : null,
        longitude: form.longitude ? Number(form.longitude) : null,
      });
      setSuccess("Safety issue report submitted successfully.");
      setForm(INITIAL_REPORT);
      loadReports();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to submit safety report."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this safety report?")) return;
    try {
      await deleteSafetyReport(id);
      setSuccess("Safety report deleted.");
      loadReports();
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to delete safety report."));
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Report Safety Issues</h1>
          <p className="page-subtitle">Flag unsafe routes, broken lighting, or incidents so administrators can review and respond.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title"><AlertTriangle size={19} color="var(--rose-600)" /> Submit New Safety Report</h2>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleAttachCurrentLocation} disabled={geoLoading}>
              <MapPin size={14} /> {geoLoading ? "Locating..." : "Use Current GPS"}
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="rep-title">Issue Title</label>
              <input id="rep-title" type="text" className="form-control" required placeholder="e.g., Non-working street lights near Metro exit"
                value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>

            <div className="grid-2" style={{ gap: "12px" }}>
              <div className="form-group">
                <label className="form-label" htmlFor="rep-category">Category</label>
                <select id="rep-category" className="form-control" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  <option value="unsafe_area">Unsafe Area / Route</option>
                  <option value="poor_lighting">Poor Street Lighting</option>
                  <option value="harassment">Harassment</option>
                  <option value="stalking">Stalking / Following</option>
                  <option value="suspicious_activity">Suspicious Activity</option>
                  <option value="transport_issue">Public Transport Safety</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="rep-severity">Severity</label>
                <select id="rep-severity" className="form-control" value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="rep-location">Location / Landmark</label>
              <input id="rep-location" type="text" className="form-control" required placeholder="Street name, bus stop, or landmark"
                value={form.location_name} onChange={(e) => setForm({ ...form, location_name: e.target.value })} />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="rep-desc">Detailed Description</label>
              <textarea id="rep-desc" className="form-control" rows={4} required placeholder="Describe what happened or why this location feels unsafe..."
                value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Send size={16} /> {submitting ? "Submitting..." : "Submit Safety Report"}
            </button>
          </form>
        </div>

        <div className="card">
          <div className="card-header"><h2 className="card-title">My Submitted Reports ({reports.length})</h2></div>
          {loading ? (
            <p style={{ color: "var(--text-muted)" }}>Loading reports...</p>
          ) : reports.length === 0 ? (
            <p style={{ color: "var(--text-muted)" }}>No safety reports submitted yet.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {reports.map((report) => (
                <div key={report.id} style={{ padding: "14px", borderRadius: "10px", border: "1px solid var(--border-soft)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px", marginBottom: "6px" }}>
                    <strong>{report.title}</strong>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <StatusBadge value={report.severity} />
                      <StatusBadge value={report.status} />
                    </div>
                  </div>
                  <p style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>
                    {report.location_name} • {report.category.replaceAll("_", " ")}
                  </p>
                  <p style={{ fontSize: "0.9rem", margin: "8px 0" }}>{report.description}</p>
                  {report.admin_notes && (
                    <div className="alert alert-info" style={{ marginBottom: "8px" }}>
                      <strong>Admin Note:</strong> {report.admin_notes}
                    </div>
                  )}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.8rem", color: "var(--text-muted)" }}>
                    <span>{new Date(report.created_at).toLocaleString()}</span>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(report.id)}>
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}