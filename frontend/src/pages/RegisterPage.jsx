import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { extractErrorMessage } from "../api/axios";
import { useAuth } from "../context/AuthContext";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone_number: "",
    password: "",
    confirm_password: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm_password) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await register(form);
      navigate("/login", {
  replace: true,
  state: { message: "Registration successful! Please login with your account." },
});
    } catch (err) {
      setError(extractErrorMessage(err, "Registration failed. Check your details."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="card">
        <div style={{ textAlign: "center", marginBottom: "22px" }}>
          <div className="stat-icon" style={{ margin: "0 auto 12px", width: "54px", height: "54px" }}>
            <UserPlus size={24} />
          </div>
          <h1 className="page-title" style={{ fontSize: "1.5rem" }}>Create Your SheSafe Account</h1>
          <p className="page-subtitle">Set up your personal safety network in under a minute.</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="reg-name">Full Name</label>
            <input id="reg-name" type="text" className="form-control" required placeholder="Ananya Sharma"
              value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="reg-email">Email Address</label>
            <input id="reg-email" type="email" className="form-control" required placeholder="ananya@example.com"
              value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="reg-phone">Phone Number</label>
            <input id="reg-phone" type="tel" className="form-control" required placeholder="+91 9876543210"
              value={form.phone_number} onChange={(e) => setForm({ ...form, phone_number: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="reg-password">Password (min 8 characters)</label>
            <input id="reg-password" type="password" className="form-control" required minLength={8}
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="reg-confirm">Confirm Password</label>
            <input id="reg-confirm" type="password" className="form-control" required minLength={8}
              value={form.confirm_password} onChange={(e) => setForm({ ...form, confirm_password: e.target.value })} />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={submitting}>
            <UserPlus size={17} />
            {submitting ? "Creating Account..." : "Register"}
          </button>
        </form>

        <p style={{ marginTop: "18px", textAlign: "center", fontSize: "0.9rem", color: "var(--text-muted)" }}>
          Already registered?{" "}
          <Link to="/login" style={{ color: "var(--rose-600)", fontWeight: 700 }}>Sign in here</Link>
        </p>
      </div>
    </div>
  );
}