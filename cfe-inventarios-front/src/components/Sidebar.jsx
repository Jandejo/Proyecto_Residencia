import { Link } from "react-router-dom";

export default function Sidebar({ rol }) {
  return (
    <aside style={{ width: 220, background: "#1e5fa3", color: "#fff", padding: 20 }}>
      <h3>CFE</h3>

      {rol === "admin" && (
        <>
          <Link to="/admin">Dashboard</Link><br />
          <Link to="/admin/usuarios">Usuarios</Link><br />
          <Link to="/admin/herramientas">Herramientas</Link><br />
          <Link to="/admin/asignaciones">Asignaciones</Link>
        </>
      )}

      {rol === "jefe" && (
        <>
          <Link to="/jefe">Dashboard</Link><br />
          <Link to="/jefe/entrega">Entregar</Link><br />
          <Link to="/jefe/devolucion">Devolución</Link>
        </>
      )}
    </aside>
  );
}
