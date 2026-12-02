import { useEffect, useState } from "react";
import { MapPin, MessageSquare, PhoneCall, ShieldAlert, X } from "lucide-react";
import { extractErrorMessage } from "../api/axios";
import { fetchContacts } from "../api/contacts";
import { dispatchEmergencySMS, triggerSOSAlert } from "../api/sos";
import { useAuth } from "../context/AuthContext";
import { useGeolocation } from "../hooks/useGeolocation";

export default function SOSModal() {
  const { sosModalOpen, setSosModalOpen } = useAuth();
  const { coords, address, loading: geoLoading, error: geoError, fetchCurrentLocation } =
    useGeolocation({ autoFetch: false });

  const [contacts, setContacts] = useState([]);
  const [message, setMessage] = useState("Emergency! I need immediate help. Please check my location.");
  const [submitting, setSubmitting] = useState(false);
  const [smsLoading, setSmsLoading] = useState(false);
  const [alertResult, setAlertResult] = useState(null);
  const [smsResult, setSmsResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!sosModalOpen) return;
    setError("");
    setAlertResult(null);
    setSmsResult(null);
    fetchCurrentLocation(true);
    fetchContacts()
      .then((res) => setContacts(res.data || []))
      .catch(() => setContacts([]));
  }, [sosModalOpen, fetchCurrentLocation]);

  if (!sosModalOpen) return null;

  const buildSmsHref = () => {
    const numbers = contacts.map((c) => c.phone_number).join(",");
    const mapLine = coords ? `\nMy Location: https://www.google.com/maps?q=${coords.latitude},${coords.longitude}` : "";
    const addrLine = address ? `\nAddress: ${address}` : "";
    const body = encodeURIComponent(`SOS ALERT: ${message}${addrLine}${mapLine}`);
    return `sms:${numbers}?body=${body}`;
  };

  const handleTriggerSOS = async () => {
    setSubmitting(true);
    setError("");
    try {
      const latestLoc = coords ? coords : await fetchCurrentLocation(true);
      const res = await triggerSOSAlert({
        latitude: latestLoc?.latitude ?? null,
        longitude: latestLoc?.longitude ?? null,
        location_address: address || latestLoc?.address || "",
        message,
      });
      setAlertResult(res.data);
      setSmsResult(res.data.sms_dispatch_summary);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to trigger SOS alert."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendEmergencySMS = async () => {
    setSmsLoading(true);
    setError("");
    try {
      const res = await dispatchEmergencySMS({
        message,
        latitude: coords?.latitude ?? null,
        longitude: coords?.longitude ?? null,
        location_address: address || "",
      });
      setSmsResult(res.data);
    } catch (err) {
      setError(extractErrorMessage(err, "Failed to prepare emergency SMS."));
    } finally {
      setSmsLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card">
        <div className="card-header">
          <h2 className="card-title" style={{ color: "var(--rose-600)" }}>
            <ShieldAlert size={22} />
            Emergency SOS Control Center
          </h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSosModalOpen(false)}>
            <X size={16} />
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {geoError && <div className="alert alert-info">{geoError}</div>}

        <div className="alert alert-info" style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
          <MapPin size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
          <div>
            <strong>Current GPS Location:</strong>{" "}
            {geoLoading
              ? "Detecting your coordinates..."
              : coords
              ? `${coords.latitude}, ${coords.longitude} (±${coords.accuracy}m)`
              : "Unavailable"}
            {address && <div style={{ fontSize: "0.84rem", marginTop: "3px" }}>{address}</div>}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="sos-message">Emergency Message</label>
          <textarea id="sos-message" className="form-control" rows={2} value={message} onChange={(e) => setMessage(e.target.value)} />
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginBottom: "18px" }}>
          <button type="button" className="btn btn-primary" disabled={submitting} onClick={handleTriggerSOS}>
            <ShieldAlert size={17} />
            {submitting ? "Sending SOS..." : "Trigger SOS Alert Now"}
          </button>
          <button type="button" className="btn btn-secondary" disabled={smsLoading} onClick={handleSendEmergencySMS}>
            <MessageSquare size={17} />
            {smsLoading ? "Preparing SMS..." : "Send Emergency SMS"}
          </button>
          {contacts.length > 0 && (
            <a href={buildSmsHref()} className="btn btn-secondary">
              <MessageSquare size={17} />
              Open Device SMS ({contacts.length})
            </a>
          )}
        </div>

        {alertResult && (
          <div className="alert alert-success">
            <strong>SOS Alert #{alertResult.id} Recorded!</strong> Status: {alertResult.status}. Saved contacts notified: {alertResult.notified_contacts_count}.
          </div>
        )}

        {smsResult && (
          <div className="alert alert-info">
            <strong>SMS Dispatch Status:</strong>{" "}
            {smsResult.mode === "twilio_gateway"
              ? `Gateway sent ${smsResult.sent_count} SMS (${smsResult.failed_count} failed).`
              : smsResult.mode === "no_contacts"
              ? "No emergency contacts saved yet. Add contacts first."
              : "Device SMS payload prepared with your live coordinates. Use 'Open Device SMS' or tap a contact below."}
          </div>
        )}

        <div>
          <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--burgundy-950)", marginBottom: "10px" }}>
            Quick Call Saved Emergency Contacts ({contacts.length})
          </h3>
          {contacts.length === 0 ? (
            <p style={{ fontSize: "0.88rem", color: "var(--text-muted)" }}>
              No saved emergency contacts found. Add trusted contacts from the Contacts page.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {contacts.map((contact) => (
                <div
                  key={contact.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "10px 12px",
                    borderRadius: "10px",
                    border: "1px solid var(--border-soft)",
                    background: "var(--rose-50)",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.92rem" }}>
                      {contact.name} {contact.is_primary && <span className="badge badge-rose">Primary</span>}
                    </div>
                    <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                      {contact.relationship} • {contact.phone_number}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <a href={`tel:${contact.phone_number}`} className="btn btn-primary btn-sm">
                      <PhoneCall size={14} /> Call
                    </a>
                    <a
                      href={`sms:${contact.phone_number}?body=${encodeURIComponent(smsResult?.sms_body || message)}`}
                      className="btn btn-secondary btn-sm"
                    >
                      SMS
                    </a>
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