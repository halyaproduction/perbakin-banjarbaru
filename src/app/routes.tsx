import { createBrowserRouter } from "react-router";
import { Providers } from "./Providers";
import { Layout } from "./components/Layout";
import { Home } from "./components/Home";
import { DataAtlet } from "./components/DataAtlet";
import { Absensi } from "./components/Absensi";
import { Skoring } from "./components/Skoring";
import { MonitoringAirPistol } from "./components/MonitoringAirPistol";
import { MonitoringAirRifle } from "./components/MonitoringAirRifle";
import { RekapanMonitoring } from "./components/RekapanMonitoring";
import { Prestasi } from "./components/Prestasi";
import { Kejuaraan } from "./components/Kejuaraan";
import { NotFound } from "./components/NotFound";
import { Login } from "./components/Login";
import { ProtectedRoute } from "./components/ProtectedRoute";

// Root component that wraps everything with Providers
function Root() {
  return (
    <Providers>
      <ProtectedRoute>
        <Layout />
      </ProtectedRoute>
    </Providers>
  );
}

// Login wrapped with Providers
function LoginWithProviders() {
  return (
    <Providers>
      <Login />
    </Providers>
  );
}

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginWithProviders />,
  },
  {
    path: "/",
    element: <Root />,
    children: [
      { index: true, Component: Home },
      { path: "data-atlet", Component: DataAtlet },
      { path: "absensi", Component: Absensi },
      { path: "skoring", Component: Skoring },
      { path: "monitoring-air-pistol", Component: MonitoringAirPistol },
      { path: "monitoring-air-rifle", Component: MonitoringAirRifle },
      { path: "rekapan-monitoring", Component: RekapanMonitoring },
      { path: "kejuaraan", Component: Kejuaraan },
      { path: "prestasi", Component: Prestasi },
      { path: "*", Component: NotFound },
    ],
  },
]);