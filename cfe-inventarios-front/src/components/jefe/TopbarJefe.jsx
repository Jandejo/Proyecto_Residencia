export default function TopbarJefe() {

  const usuario = JSON.parse(localStorage.getItem("user"));

  return (
    <header className="topbar">

      <div className="topbar-left">
        <h1>Panel del Líder</h1>
      </div>

      <div className="topbar-right">
        <span className="user-info">
          {usuario?.nombre} | {usuario?.rol === "jefe" ? "Líder" : usuario?.rol}
        </span>
      </div>

    </header>
  );
}