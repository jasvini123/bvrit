import { Routes, Route, Navigate, Link } from "react-router-dom";
import { LoginPage } from "./pages/LoginPage.jsx";
import { RegisterPage } from "./pages/RegisterPage.jsx";
import { DashboardPage } from "./pages/DashboardPage.jsx";
import { ProfileSetup } from "./pages/ProfileSetup.jsx";
import { ProfileEdit } from "./pages/ProfileEdit.jsx";
import { UploadMedical } from "./pages/UploadMedical.jsx";
import { MedicalDashboard } from "./pages/MedicalDashboard.jsx";
import { QRDisplay } from "./pages/QRDisplay.jsx";
import { EmergencyView } from "./pages/EmergencyView.jsx";
import { PrivateRoute } from "./components/PrivateRoute.jsx";
import { useAuth } from "./context/AuthContext.jsx";

export default function App() {
  const { isAuthenticated, user, logout } = useAuth();

  return (
    <div className="app">
      <header className="navbar">
        <div className="navbar-left">
          <Link to="/" className="brand">
            LiveQR
          </Link>
        </div>
        <nav className="navbar-right">
          {isAuthenticated ? (
            <>
              <Link to="/medical/dashboard" className="nav-link">
                Medical
              </Link>
              <span className="welcome">Hi, {user?.name}</span>
              <button className="btn-secondary" onClick={logout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link">
                Login
              </Link>
              <Link to="/register" className="nav-link">
                Register
              </Link>
            </>
          )}
        </nav>
      </header>

      <main className="container">
        <Routes>
          <Route
            path="/"
            element={
              isAuthenticated ? <Navigate to="/dashboard" /> : <Navigate to="/login" />
            }
          />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Existing protected routes */}
          <Route
            path="/dashboard"
            element={
              <PrivateRoute>
                <DashboardPage />
              </PrivateRoute>
            }
          />
          <Route
            path="/profile/setup"
            element={
              <PrivateRoute>
                <ProfileSetup />
              </PrivateRoute>
            }
          />
          <Route
            path="/profile/edit"
            element={
              <PrivateRoute>
                <ProfileEdit />
              </PrivateRoute>
            }
          />

          {/* New Medical routes — protected */}
          <Route
            path="/medical/upload"
            element={
              <PrivateRoute>
                <UploadMedical />
              </PrivateRoute>
            }
          />
          <Route
            path="/medical/dashboard"
            element={
              <PrivateRoute>
                <MedicalDashboard />
              </PrivateRoute>
            }
          />
          <Route
            path="/medical/qr"
            element={
              <PrivateRoute>
                <QRDisplay />
              </PrivateRoute>
            }
          />
          <Route
            path="/medical/qr/:recordId"
            element={
              <PrivateRoute>
                <QRDisplay />
              </PrivateRoute>
            }
          />

          {/* Public emergency view — accessible via QR scan (no auth required) */}
          <Route path="/medical-profile/:userId" element={<EmergencyView />} />
          <Route path="/record/:recordId" element={<EmergencyView />} />

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
  );
}
