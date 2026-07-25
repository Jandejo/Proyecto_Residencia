import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "../pages/login";

import AdminLayout from "../pages/admin/AdminLayout";
import AdminDashboard from "../pages/admin/Dashboard";
import Usuarios from "../pages/admin/Usuarios";
import HerramientasAdmin from "../pages/admin/Herramientas";
import Adquisiciones from "../pages/admin/Adquisiciones";
import ReportesAdmin from "../pages/admin/Reportes";
import Configuracion from "../pages/admin/Configuracion";

import JefeLayout from "../pages/jefe/JefeLayout";
import JefeDashboard from "../pages/jefe/Dashboard";
import Prestamos from "../pages/jefe/Prestamos";
import Empleados from "../pages/jefe/Empleados";
import Herramientas from "../pages/jefe/Herramientas";

import ProtectedRoute from "../components/admin/ProtectedRoute";

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />

        {/* ADMIN */}
        <Route
          path="/admin/*"
          element={
            <ProtectedRoute rol="admin">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="usuarios" element={<Usuarios />} />
          <Route path="herramientas" element={<HerramientasAdmin />} />
          <Route path="adquisiciones" element={<Adquisiciones />} />
          <Route path="reportes" element={<ReportesAdmin />} />
          <Route path="configuracion" element={<Configuracion />} />
        </Route>

        {/* JEFE */}
        <Route
          path="/jefe/*"
          element={
            <ProtectedRoute rol="jefe">
              <JefeLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<JefeDashboard />} />
          <Route path="prestamos" element={<Prestamos />} />
          <Route path="empleados" element={<Empleados />} />
          <Route path="herramientas" element={<Herramientas />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
