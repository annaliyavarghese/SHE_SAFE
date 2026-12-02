import { Link, Navigate } from "react-router-dom";
import { AlertTriangle, Compass, MapPin, PhoneCall, Shield, Siren } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function HomePage() {
  const { user } = useAuth();
  if (user) return <Navigate to="/dashboard" replace />;

  const features = [
    { icon: Siren, title: "Instant SOS Alerts", desc: "Trigger an emergency SOS with one tap, attach live GPS coordinates, and alert your trusted circle immediately." },
    { icon: PhoneCall, title: "Emergency SMS & Calls", desc: "Send location-stamped SMS messages and place direct emergency calls to your saved contacts without delay." },
    { icon: MapPin, title: "Live Location Tracking", desc: "Track your real-time GPS coordinates, resolve street addresses, and copy shareable Google Maps links." },
    { icon: Compass, title: "Nearby Emergency Help", desc: "Locate nearby hospitals, police stations, and bus stops around your current position using OpenStreetMap data." },
    { icon: AlertTriangle, title: "Safety Issue Reporting", desc: "Report poorly lit areas, harassment, or unsafe routes with GPS coordinates so administrators can take action." },
    { icon: Shield, title: "Protected & Role-Based", desc: "Secured with JWT authentication, encrypted passwords, and dedicated user and administrator dashboards." },
  ];

  return (
    <div>
      <section className="hero">
        <div className="hero-grid">
          <div>
            <span className="badge badge-rose" style={{ marginBottom: "14px", fontSize: "0.82rem" }}>
              24/7 Women Safety Companion
            </span>
            <h1>Stay Connected, Protected, and Empowered Everywhere.</h1>
            <p>
              SheSafe combines instant SOS alerts, live GPS location sharing, trusted emergency contacts,
              nearby hospitals and police stations, and community safety reporting in one responsive platform.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
              <Link to="/register" className="btn btn-secondary">Get Started Free</Link>
              <Link to="/login" className="btn btn-outline-light">Sign In to Account</Link>
            </div>
          </div>

          <div className="card" style={{ background: "rgba(255, 255, 255, 0.97)", color: "var(--text-main)" }}>
            <h2 className="card-title" style={{ marginBottom: "12px" }}>
              <PhoneCall size={20} color="var(--rose-600)" />
              24/7 Emergency Helplines
            </h2>
            <p style={{ fontSize: "0.88rem", color: "var(--text-muted)", marginBottom: "14px" }}>
              Tap any helpline below to dial immediately from your device:
            </p>
            <div style={{ display: "grid", gap: "10px" }}>
              {[
                { label: "National Emergency", number: "112" },
                { label: "Women Helpline", number: "1091" },
                { label: "Police Control Room", number: "100" },
                { label: "Medical Ambulance", number: "108" },
              ].map((h) => (
                <a
                  key={h.number}
                  href={`tel:${h.number}`}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "10px 14px",
                    borderRadius: "10px",
                    background: "var(--rose-50)",
                    border: "1px solid var(--border-soft)",
                    fontWeight: 700,
                    color: "var(--burgundy-950)",
                  }}
                >
                  <span>{h.label}</span>
                  <span style={{ color: "var(--rose-600)" }}>{h.number}</span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="page-header">
          <div>
            <h2 className="page-title">Core Safety Capabilities</h2>
            <p className="page-subtitle">Built for rapid response during critical moments on both desktop and mobile devices.</p>
          </div>
        </div>
        <div className="grid-3">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="card">
                <div className="stat-icon" style={{ marginBottom: "14px" }}><Icon size={22} /></div>
                <h3 style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--burgundy-950)", marginBottom: "6px" }}>{f.title}</h3>
                <p style={{ fontSize: "0.9rem", color: "var(--text-muted)" }}>{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}