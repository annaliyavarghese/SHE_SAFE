import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ExternalLink, LayoutDashboard, Search, ShieldAlert, Siren, Trash2, Users } from "lucide-react";
import {
  deleteAdminSafetyReport, deleteAdminUser, fetchAdminDashboard,
  fetchAdminSOSAlerts, fetchAdminSafetyReports, fetchAdminUsers,
  updateAdminSOSAlert, updateAdminSafetyReport, updateAdminUser,
} from "../api/admin";
import { extractErrorMessage } from "../api/axios";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";

const ADMIN_TABS = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "users", label: "User Management", icon: Users },
  { key: "sos", label: "SOS Alerts", icon: Siren },
  { key: "reports", label: "Safety Reports", icon: AlertTriangle },
];

export default function AdminDashboardPage() {
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [sosAlerts, setSosAlerts] = useState([]);
  const [reports, setReports] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [sosFilter, setSosFilter] = useState("");
  const [reportFilter, setReportFilter] = useState("");
  const [sosDrafts, setSosDrafts] = useState({});
  const [reportDrafts, setReportDrafts] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchAdminDashboard();
      setOverview(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load admin dashboard."));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchAdminUsers(userSearch ? { search: userSearch } : {});
      setUsers(res.data?.results || res.data || []);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load users."));
    } finally {
      setLoading(false);
    }
  }, [userSearch]);

  const loadSOSAlerts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchAdminSOSAlerts(sosFilter ? { status: sosFilter } : {});
      const list = res.data?.results || res.data || [];
      setSosAlerts(list);
      const drafts = {};
      list.forEach((item) => { drafts[item.id] = { status: item.status, admin_notes: item.admin_notes || "" }; });
      setSosDrafts(drafts);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load SOS alerts."));
    } finally {
      setLoading(false);
    }
  }, [sosFilter]);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchAdminSafetyReports(reportFilter ? { status: reportFilter } : {});
      const list = res.data?.results || res.data || [];
      setReports(list);
      const drafts = {};
      list.forEach((item) => { drafts[item.id] = { status: item.status, admin_notes: item.admin_notes || "" }; });
      setReportDrafts(drafts);
    } catch (err) {
      setError(extractErrorMessage(err, "Unable to load safety reports."));
    } finally {
      setLoading(false);
    }
  }, [reportFilter]);

  useEffect(() => {
    if (activeTab === "overview") loadOverview();
    if (activeTab === "users") loadUsers();
    if (activeTab === "sos") loadSOSAlerts();
    if (activeTab === "reports") loadReports();
  }, [activeTab, loadOverview, loadUsers, loadSOSAlerts, loadReports]);

  const handleToggleUserActive = async (targetUser) => {
    setFeedback(""); setError("");
    try {
      await updateAdminUser(targetUser.id, { is_active: !targetUser.is_active });
      setFeedback(`${targetUser.email} is now ${!targetUser.is_active ? "active" : "deactivated"}.`);
      loadUsers(); loadOverview();
    } catch (err) { setError(extractErrorMessage(err, "Failed to update user status.")); }
  };

  const handleToggleUserRole = async (targetUser) => {
    setFeedback(""); setError("");
    try {
      await updateAdminUser(targetUser.id, { is_staff: !targetUser.is_staff });
      setFeedback(`${targetUser.email} role updated to ${!targetUser.is_staff ? "Admin" : "User"}.`);
      loadUsers();
    } catch (err) { setError(extractErrorMessage(err, "Failed to update user role.")); }
  };

  const handleDeleteUser = async (targetUser) => {
    if (!window.confirm(`Permanently delete user ${targetUser.email}?`)) return;
    setFeedback(""); setError("");
    try {
      await deleteAdminUser(targetUser.id);
      setFeedback(`Deleted user ${targetUser.email}.`);
      loadUsers(); loadOverview();
    } catch (err) { setError(extractErrorMessage(err, "Failed to delete user.")); }
  };

  const handleSaveSOS = async (id) => {
    setFeedback(""); setError("");
    try {
      await updateAdminSOSAlert(id, sosDrafts[id]);
      setFeedback(`SOS Alert #${id} updated.`);
      loadSOSAlerts(); loadOverview();
    } catch (err) { setError(extractErrorMessage(err, "Failed to update SOS alert.")); }
  };

  const handleSaveReport = async (id) => {
    setFeedback(""); setError("");
    try {
      await updateAdminSafetyReport(id, reportDrafts[id]);
      setFeedback(`Safety Report #${id} updated.`);
      loadReports(); loadOverview();
    } catch (err) { setError(extractErrorMessage(err, "Failed to update safety report.")); }
  };

  const handleDeleteReport = async (id) => {
    if (!window.confirm(`Delete Safety Report #${id}?`)) return;
    try {
      await deleteAdminSafetyReport(id);
      setFeedback(`Safety Report #${id} deleted.`);
      loadReports(); loadOverview();
    } catch (err) { setError(extractErrorMessage(err, "Failed to delete safety report.")); }
  };

  const stats = overview?.stats || {};

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <ShieldAlert size={28} color="var(--rose-600)" /> Admin Control Center
          </h1>
          <p className="page-subtitle">Monitor platform activity, manage users, respond to SOS alerts, and review safety reports.</p>
        </div>
      </div>

      <div className="tabs">
        {ADMIN_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button key={tab.key} type="button" className={`tab-btn ${activeTab === tab.key ? "active" : ""}`} onClick={() => setActiveTab(tab.key)}>
              <Icon size={16} /> {tab.label}
            </button>
          );
        })}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && <div className="alert alert-success">{feedback}</div>}

      {activeTab === "overview" && (
        <div>
          <div className="grid-4" style={{ marginBottom: "22px" }}>
            <div className="stat-card">
              <div><div className="stat-value">{stats.total_users ?? 0}</div><div className="stat-label">Registered Users ({stats.active_users ?? 0} active)</div></div>
              <div className="stat-icon"><Users size={22} /></div>
            </div>
            <div className="stat-card">
              <div><div className="stat-value">{stats.active_sos ?? 0}</div><div className="stat-label">Active SOS ({stats.total_sos ?? 0} total)</div></div>
              <div className="stat-icon"><Siren size={22} /></div>
            </div>
            <div className="stat-card">
              <div><div className="stat-value">{stats.pending_reports ?? 0}</div><div className="stat-label">Pending Reports ({stats.total_reports ?? 0} total)</div></div>
              <div className="stat-icon"><AlertTriangle size={22} /></div>
            </div>
            <div className="stat-card">
              <div><div className="stat-value">{stats.critical_reports ?? 0}</div><div className="stat-label">High / Critical Open Reports</div></div>
              <div className="stat-icon"><ShieldAlert size={22} /></div>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Latest SOS Alerts</h2>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActiveTab("sos")}>Manage All</button>
              </div>
              {(overview?.recent_sos || []).length === 0 ? (
                <p style={{ color: "var(--text-muted)" }}>No SOS alerts yet.</p>
              ) : (
                <div style={{ display: "grid", gap: "10px" }}>
                  {overview.recent_sos.map((item) => (
                    <div key={item.id} style={{ padding: "12px", borderRadius: "10px", border: "1px solid var(--border-soft)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                        <strong>#{item.id} • {item.user_name || item.user_email}</strong>
                        <StatusBadge value={item.status} />
                      </div>
                      <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>{item.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Latest Safety Reports</h2>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setActiveTab("reports")}>Manage All</button>
              </div>
              {(overview?.recent_reports || []).length === 0 ? (
                <p style={{ color: "var(--text-muted)" }}>No safety reports yet.</p>
              ) : (
                <div style={{ display: "grid", gap: "10px" }}>
                  {overview.recent_reports.map((rep) => (
                    <div key={rep.id} style={{ padding: "12px", borderRadius: "10px", border: "1px solid var(--border-soft)" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                        <strong>{rep.title}</strong>
                        <StatusBadge value={rep.status} />
                      </div>
                      <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>{rep.location_name} • {rep.user_email}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "users" && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Registered Users ({users.length})</h2>
            <div style={{ display: "flex", gap: "8px" }}>
              <input type="text" className="form-control" placeholder="Search name, email, phone..." value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)} style={{ width: "240px" }} />
              <button type="button" className="btn btn-secondary btn-sm" onClick={loadUsers}><Search size={15} /> Search</button>
            </div>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>User</th><th>Phone</th><th>Activity</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <tr key={u.id}>
                      <td><strong>{u.full_name || u.username}</strong><div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>{u.email}</div></td>
                      <td>{u.phone_number || "—"}</td>
                      <td style={{ fontSize: "0.84rem" }}>{u.contacts_count ?? 0} contacts • {u.sos_count ?? 0} SOS • {u.reports_count ?? 0} reports</td>
                      <td><span className={`badge ${u.is_staff ? "badge-rose" : "badge-neutral"}`}>{u.is_staff ? "Admin" : "User"}</span></td>
                      <td><span className={`badge ${u.is_active ? "badge-success" : "badge-danger"}`}>{u.is_active ? "Active" : "Inactive"}</span></td>
                      <td>
                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                          <button type="button" className="btn btn-secondary btn-sm" disabled={isSelf} onClick={() => handleToggleUserActive(u)}>
                            {u.is_active ? "Deactivate" : "Activate"}
                          </button>
                          <button type="button" className="btn btn-secondary btn-sm" disabled={isSelf} onClick={() => handleToggleUserRole(u)}>
                            {u.is_staff ? "Make User" : "Make Admin"}
                          </button>
                          <button type="button" className="btn btn-danger btn-sm" disabled={isSelf} onClick={() => handleDeleteUser(u)}>
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "sos" && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">SOS Alert Management ({sosAlerts.length})</h2>
            <select className="form-control" style={{ width: "auto" }} value={sosFilter} onChange={(e) => setSosFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="acknowledged">Acknowledged</option>
              <option value="dispatched">Help Dispatched</option>
              <option value="resolved">Resolved</option>
              <option value="false_alarm">False Alarm</option>
            </select>
          </div>
          {loading ? (
            <p style={{ color: "var(--text-muted)" }}>Loading SOS alerts...</p>
          ) : sosAlerts.length === 0 ? (
            <p style={{ color: "var(--text-muted)" }}>No SOS alerts found.</p>
          ) : (
            <div style={{ display: "grid", gap: "14px" }}>
              {sosAlerts.map((alert) => {
                const draft = sosDrafts[alert.id] || { status: alert.status, admin_notes: alert.admin_notes || "" };
                return (
                  <div key={alert.id} style={{ padding: "16px", borderRadius: "12px", border: "1px solid var(--border-soft)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "10px", marginBottom: "8px" }}>
                      <div>
                        <strong>SOS #{alert.id} — {alert.user_name} ({alert.user_email})</strong>
                        <div style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}>
                          Phone: {alert.user_phone || "N/A"} • {new Date(alert.created_at).toLocaleString()}
                        </div>
                      </div>
                      <StatusBadge value={alert.status} />
                    </div>
                    <p style={{ marginBottom: "8px" }}>{alert.message}</p>
                    {alert.maps_url && (
                      <p style={{ marginBottom: "10px", fontSize: "0.86rem" }}>
                        Location: {alert.location_address || `${alert.latitude}, ${alert.longitude}`}{" "}
                        <a href={alert.maps_url} target="_blank" rel="noreferrer" style={{ color: "var(--rose-600)", fontWeight: 700 }}>
                          <ExternalLink size={13} style={{ verticalAlign: "middle" }} /> Open Map
                        </a>
                      </p>
                    )}
                    <div className="grid-2" style={{ gap: "10px", alignItems: "end" }}>
                      <div>
                        <label className="form-label">Update Status</label>
                        <select className="form-control" value={draft.status}
                          onChange={(e) => setSosDrafts((prev) => ({ ...prev, [alert.id]: { ...draft, status: e.target.value } }))}>
                          <option value="active">Active</option>
                          <option value="acknowledged">Acknowledged</option>
                          <option value="dispatched">Help Dispatched</option>
                          <option value="resolved">Resolved</option>
                          <option value="false_alarm">False Alarm</option>
                        </select>
                      </div>
                      <div>
                        <label className="form-label">Responder / Admin Notes</label>
                        <input type="text" className="form-control" placeholder="Add action taken..." value={draft.admin_notes}
                          onChange={(e) => setSosDrafts((prev) => ({ ...prev, [alert.id]: { ...draft, admin_notes: e.target.value } }))} />
                      </div>
                    </div>
                    <div style={{ marginTop: "10px" }}>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSaveSOS(alert.id)}>Save SOS Update</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === "reports" && (
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Safety Report Management ({reports.length})</h2>
            <select className="form-control" style={{ width: "auto" }} value={reportFilter} onChange={(e) => setReportFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="pending">Pending Review</option>
              <option value="under_review">Under Review</option>
              <option value="resolved">Resolved</option>
              <option value="dismissed">Dismissed</option>
            </select>
          </div>
          {loading ? (
            <p style={{ color: "var(--text-muted)" }}>Loading reports...</p>
          ) : reports.length === 0 ? (
            <p style={{ color: "var(--text-muted)" }}>No safety reports found.</p>
          ) : (
            <div style={{ display: "grid", gap: "14px" }}>
              {reports.map((report) => {
                const draft = reportDrafts[report.id] || { status: report.status, admin_notes: report.admin_notes || "" };
                return (
                  <div key={report.id} style={{ padding: "16px", borderRadius: "12px", border: "1px solid var(--border-soft)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "10px", marginBottom: "6px" }}>
                      <div>
                        <strong>#{report.id} — {report.title}</strong>
                        <div style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}>
                          Reported by {report.user_name} ({report.user_email}) • {report.location_name}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <StatusBadge value={report.severity} />
                        <StatusBadge value={report.status} />
                      </div>
                    </div>
                    <p style={{ fontSize: "0.92rem", marginBottom: "10px" }}>{report.description}</p>
                    <div className="grid-2" style={{ gap: "10px", alignItems: "end" }}>
                      <div>
                        <label className="form-label">Review Status</label>
                        <select className="form-control" value={draft.status}
                          onChange={(e) => setReportDrafts((prev) => ({ ...prev, [report.id]: { ...draft, status: e.target.value } }))}>
                          <option value="pending">Pending Review</option>
                          <option value="under_review">Under Review</option>
                          <option value="resolved">Resolved</option>
                          <option value="dismissed">Dismissed</option>
                        </select>
                      </div>
                      <div>
                        <label className="form-label">Admin Notes</label>
                        <input type="text" className="form-control" placeholder="Resolution or investigation notes..." value={draft.admin_notes}
                          onChange={(e) => setReportDrafts((prev) => ({ ...prev, [report.id]: { ...draft, admin_notes: e.target.value } }))} />
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: "8px", marginTop: "10px" }}>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSaveReport(report.id)}>Save Review</button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteReport(report.id)}>
                        <Trash2 size={14} /> Delete Report
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}