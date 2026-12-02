import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="card" style={{ textAlign: "center", padding: "48px" }}>
        <p style={{ color: "var(--burgundy-900)", fontWeight: 600 }}>
          Verifying your SheSafe session...
        </p>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && !user.is_staff) return <Navigate to="/dashboard" replace />;

  return children;
}