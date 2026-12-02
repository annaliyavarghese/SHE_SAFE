import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  AlertTriangle, Compass, LayoutDashboard, LogOut,
  MapPin, Menu, PhoneCall, Shield, ShieldAlert, UserCheck, X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout, setSosModalOpen } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    setMenuOpen(false);
    navigate("/login");
  };

  const navItems = user
    ? [
        { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { to: "/contacts", label: "Contacts", icon: PhoneCall },
        { to: "/location", label: "Live Location", icon: MapPin },
        { to: "/nearby", label: "Nearby Help", icon: Compass },
        { to: "/reports", label: "Report Issue", icon: AlertTriangle },
        { to: "/profile", label: "Profile", icon: UserCheck },
      ]
    : [];

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={user ? "/dashboard" : "/"} className="brand">
          <span className="brand-badge">
            <Shield size={20} />
          </span>
          <span>SheSafe</span>
        </Link>

        {user && (
          <nav className="nav-links" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
                >
                  <Icon size={16} />
                  {item.label}
                </NavLink>
              );
            })}
            {user.is_staff && (
              <NavLink
                to="/admin"
                className={({ isActive }) => `nav-link admin-link ${isActive ? "active" : ""}`}
              >
                <ShieldAlert size={16} />
                Admin
              </NavLink>
            )}
          </nav>
        )}

        <div className="nav-actions">
          {user ? (
            <>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setSosModalOpen(true)}>
                SOS Alert
              </button>
              <button type="button" className="btn btn-outline-light btn-sm" onClick={handleLogout}>
                <LogOut size={15} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline-light btn-sm">Login</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Create Account</Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="mobile-menu-btn"
          aria-label="Toggle menu"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      <div className={`mobile-drawer ${menuOpen ? "open" : ""}`}>
        {user ? (
          <>
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className="nav-link" onClick={() => setMenuOpen(false)}>
                {item.label}
              </NavLink>
            ))}
            {user.is_staff && (
              <NavLink to="/admin" className="nav-link admin-link" onClick={() => setMenuOpen(false)}>
                Admin Panel
              </NavLink>
            )}
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setMenuOpen(false);
                setSosModalOpen(true);
              }}
            >
              Trigger SOS Alert
            </button>
            <button type="button" className="btn btn-outline-light btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="nav-link" onClick={() => setMenuOpen(false)}>Login</Link>
            <Link to="/register" className="nav-link" onClick={() => setMenuOpen(false)}>Register</Link>
          </>
        )}
      </div>
    </header>
  );
}