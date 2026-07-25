import { Link } from "react-router-dom";

export default function Sidebar() {
  return (
    <div className="sidebar">
      <h2>CFE Inventarios</h2>

      <Link to="/admin">Dashboard</Link>
      <Link to="/admin/usuarios">Usuarios</Link>
      <Link to="/admin/herramientas">Herramientas</Link>
      <Link to="/admin/adquisiciones">Adquisiciones</Link>
      <Link to="/admin/reportes">Reportes</Link>
      <Link to="/admin/configuracion">Configuracion</Link>
    </div>
  );
}
