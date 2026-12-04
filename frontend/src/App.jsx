
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import FloatingSOSButton from "./components/FloatingSOSButton";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import { ProtectedRoute } from "./components/ProtectedRoute";
import SOSModal from "./components/SOSModal";
import { AuthProvider } from "./context/AuthContext";

import AdminDashboardPage from "./pages/AdminDashboardPage";
import ContactsPage from "./pages/ContactsPage";
import DashboardPage from "./pages/DashboardPage";
import HomePage from "./pages/HomePage";
import LocationPage from "./pages/LocationPage";
import LoginPage from "./pages/LoginPage";
import NearbyServicesPage from "./pages/NearbyServicesPage";
import ProfilePage from "./pages/ProfilePage";
import RegisterPage from "./pages/RegisterPage";
import ReportsPage from "./pages/ReportsPage";

export default function App() {
  return (
    <BrowserRouter basename="/SHE_SAFE">
      <AuthProvider>
        <div className="app-shell">

          <Navbar />

          <main className="main-content">
            <Routes>
              <Route path="/" element={<HomePage />} />

              <Route path="/login" element={<LoginPage />} />

              <Route path="/register" element={<RegisterPage />} />

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/contacts"
                element={
                  <ProtectedRoute>
                    <ContactsPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/location"
                element={
                  <ProtectedRoute>
                    <LocationPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/nearby"
                element={
                  <ProtectedRoute>
                    <NearbyServicesPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/reports"
                element={
                  <ProtectedRoute>
                    <ReportsPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin"
                element={
                  <ProtectedRoute adminOnly>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="*"
                element={<Navigate to="/" replace />}
              />
            </Routes>
          </main>

          <Footer />

          <FloatingSOSButton />

          <SOSModal />

        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
