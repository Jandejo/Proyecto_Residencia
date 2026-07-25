export default function Topbar() {

  const logout = () => {
    localStorage.clear();
    window.location.href = "/";
  };

  return (
    <div className="topbar">

      <h1>Panel Administrador</h1>

      <div>
        <span style={{marginRight:"15px", fontWeight:"500"}}>
          Admin
        </span>

        <button onClick={logout}>
          Cerrar sesión
        </button>
      </div>

    </div>
  );
}