import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import AppLayout from "./components/AppLayout";
import Loading from "./components/Loading";
import {
  AdminRoute,
  ProtectedRoute,
  PublicOnlyRoute,
  RequireProfile,
} from "./components/RouteGuards";

// Las páginas se cargan bajo demanda: el bundle inicial solo incluye el shell.
const AccountPage = lazy(() => import("./pages/AccountPage"));
const AdminPage = lazy(() => import("./pages/AdminPage"));
const AdminTitlePage = lazy(() => import("./pages/AdminTitlePage"));
const BrowsePage = lazy(() => import("./pages/BrowsePage"));
const HomePage = lazy(() => import("./pages/HomePage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const MyListPage = lazy(() => import("./pages/MyListPage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));
const ProfilesPage = lazy(() => import("./pages/ProfilesPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const TitlePage = lazy(() => import("./pages/TitlePage"));
const WatchPage = lazy(() => import("./pages/WatchPage"));

export default function App() {
  return (
    <Suspense fallback={<Loading fullScreen label="Cargando NClone…" />}>
      <Routes>
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/profiles" element={<ProfilesPage />} />

          <Route element={<RequireProfile />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/browse" element={<BrowsePage />} />
              <Route path="/title/:slug" element={<TitlePage />} />
              <Route path="/my-list" element={<MyListPage />} />
              <Route path="/account" element={<AccountPage />} />
            </Route>

            <Route path="/watch/:slug" element={<WatchPage />} />

            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/admin/titles/:slug" element={<AdminTitlePage />} />
            </Route>
          </Route>
        </Route>

        <Route path="/404" element={<NotFoundPage />} />
        <Route path="*" element={<Navigate to="/404" replace />} />
      </Routes>
    </Suspense>
  );
}
