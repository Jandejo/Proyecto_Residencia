import { NavLink } from "react-router-dom";

export default function SidebarJefe() {

  const logout = () => {
    localStorage.removeItem("token");
    window.location.href = "/";
  };

  return (
    <aside className="sidebar">

      <div className="sidebar-top">
        <h2>Líder CFE</h2>

        <nav>
          <NavLink to="/jefe/">Dashboard</NavLink>
          <NavLink to="/jefe/empleados">Empleados</NavLink>
          <NavLink to="/jefe/herramientas">Herramientas</NavLink>
          <NavLink to="/jefe/prestamos">Préstamos</NavLink>
        </nav>
      </div>

      <div className="sidebar-bottom">
        <button className="logout-btn" onClick={logout}>
          Cerrar sesión
        </button>
      </div>

    </aside>
  );
}