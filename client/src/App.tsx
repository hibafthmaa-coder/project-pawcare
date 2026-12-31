import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import type { ReactNode } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { LandingPage } from "./pages/LandingPage";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { DashboardPage } from "./pages/DashboardPage";
import { PetsPage } from "./pages/PetsPage";
import { PetDetailPage } from "./pages/PetDetailPage";
import { VaccineCardPage } from "./pages/VaccineCardPage";
import { AppointmentsPage } from "./pages/AppointmentsPage";
import { ClinicPage } from "./pages/ClinicPage";
import { AdminPage } from "./pages/AdminPage";
import { SharePage } from "./pages/SharePage";

function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles?: ("OWNER" | "VET" | "ADMIN")[];
  children: ReactNode;
}) {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8 text-sm text-stone-500">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <Navigate
        to={user.role === "OWNER" ? "/dashboard" : user.role === "ADMIN" ? "/admin" : "/clinic"}
        replace
      />
    );
  }
  return <>{children}</>;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/share/:token" element={<SharePage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={["OWNER"]}>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pets"
            element={
              <ProtectedRoute allowedRoles={["OWNER", "VET"]}>
                <PetsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pets/:id"
            element={
              <ProtectedRoute allowedRoles={["OWNER", "VET"]}>
                <PetDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/pets/:id/vaccine-card"
            element={
              <ProtectedRoute allowedRoles={["OWNER", "VET"]}>
                <VaccineCardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/appointments"
            element={
              <ProtectedRoute allowedRoles={["OWNER"]}>
                <AppointmentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/clinic"
            element={
              <ProtectedRoute allowedRoles={["VET", "ADMIN"]}>
                <ClinicPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminPage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
