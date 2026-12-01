import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import Loading from "./Loading";

export function ProtectedRoute() {
  const { user, initializing } = useAuth();
  if (initializing) return <Loading fullScreen label="Preparando NClone…" />;
  if (!user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { user, initializing } = useAuth();
  if (initializing) return <Loading fullScreen label="Preparando NClone…" />;
  if (user) return <Navigate to="/" replace />;
  return <Outlet />;
}

export function RequireProfile() {
  const { activeProfile } = useAuth();
  if (!activeProfile) return <Navigate to="/profiles" replace />;
  return <Outlet />;
}

export function AdminRoute() {
  const { user } = useAuth();
  if (!user?.is_superuser) return <Navigate to="/" replace />;
  return <Outlet />;
}
