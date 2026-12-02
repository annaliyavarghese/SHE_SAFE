import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogIn, Shield } from "lucide-react";
import { extractErrorMessage } from "../api/axios";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await login(form);
      navigate(user.is_staff ? "/admin" : "/dashboard");
    } catch (err) {
      setError(extractErrorMessage(err, "Invalid credentials. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="card">
        <div style={{ textAlign: "center", marginBottom: "22px" }}>
          <div className="stat-icon" style={{ margin: "0 auto 12px", width: "54px", height: "54px" }}>
            <Shield size={26} />
          </div>
          <h1 className="page-title" style={{ fontSize: "1.5rem" }}>Sign In to SheSafe</h1>
          <p className="page-subtitle">Access your safety dashboard, emergency contacts, and SOS tools.</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">Email or Username</label>
            <input
              id="login-email"
              type="text"
              className="form-control"
              required
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              className="form-control"
              required
              placeholder="Enter your password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={submitting}>
            <LogIn size={17} />
            {submitting ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <p style={{ marginTop: "18px", textAlign: "center", fontSize: "0.9rem", color: "var(--text-muted)" }}>
          New to SheSafe?{" "}
          <Link to="/register" style={{ color: "var(--rose-600)", fontWeight: 700 }}>Create an account</Link>
        </p>
      </div>
    </div>
  );
}