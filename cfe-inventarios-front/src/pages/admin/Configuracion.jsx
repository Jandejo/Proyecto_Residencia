import { useEffect, useMemo, useState } from "react";
import { FaCog, FaSearch } from "react-icons/fa";
import { getUser, updateUserPreferences } from "../../services/userService";
import "../../styles/admin.css";

const normalizarTexto = (texto = "") =>
  String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export default function Configuracion() {
  const [usuarios, setUsuarios] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [guardandoId, setGuardandoId] = useState(null);

  useEffect(() => {
    cargarUsuarios();
  }, []);

  const cargarUsuarios = async () => {
    const data = await getUser("jefe");
    setUsuarios(Array.isArray(data) ? data : []);
  };

  const usuariosFiltrados = useMemo(() => {
    const textoBusqueda = normalizarTexto(busqueda);

    return usuarios
      .filter((usuario) => usuario.rol === "jefe")
      .filter((usuario) => {
        const texto = normalizarTexto(
          `${usuario.nombre} ${usuario.rol} ${usuario.puesto || ""} ${usuario.zona || ""}`
        );

        return !textoBusqueda || texto.includes(textoBusqueda);
      });
  }, [usuarios, busqueda]);

  const cambiarOrdenHerramientas = async (usuario, valor) => {
    setGuardandoId(usuario.id);

    try {
      const actualizado = await updateUserPreferences(usuario.id, {
        herramientas_orden_alfabetico: valor
      });

      setUsuarios((prev) =>
        prev.map((item) =>
          item.id === usuario.id
            ? {
                ...item,
                herramientas_orden_alfabetico: actualizado.herramientas_orden_alfabetico
              }
            : item
        )
      );
    } catch (error) {
      alert(error.response?.data?.error || "Error actualizando preferencias");
    } finally {
      setGuardandoId(null);
    }
  };

  return (
    <div className="card">
      <div className="settings-header">
        <div>
          <span className="admin-dashboard-eyebrow">Administracion</span>
          <h2>Configuracion de jefes</h2>
        </div>

        <div className="settings-search">
          <FaSearch />
          <input
            placeholder="Buscar jefe..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
      </div>

      <div className="table-container">
        <table className="table settings-table">
          <thead>
            <tr>
              <th>Jefe</th>
              <th>Rol</th>
              <th>Puesto</th>
              <th>Zona</th>
              <th>Orden de herramientas</th>
            </tr>
          </thead>

          <tbody>
            {usuariosFiltrados.map((usuario) => {
              const ordenAlfabetico =
                usuario.herramientas_orden_alfabetico !== false;

              return (
                <tr key={usuario.id}>
                  <td>{usuario.nombre}</td>
                  <td>
                    <span className={`badge ${usuario.rol}`}>
                      {usuario.rol.toUpperCase()}
                    </span>
                  </td>
                  <td>{usuario.puesto || "-"}</td>
                  <td>{usuario.zona || "-"}</td>
                  <td>
                    <label className="settings-toggle">
                      <input
                        type="checkbox"
                        checked={ordenAlfabetico}
                        disabled={guardandoId === usuario.id}
                        onChange={(e) =>
                          cambiarOrdenHerramientas(usuario, e.target.checked)
                        }
                      />
                      <span>
                        <FaCog />
                        {ordenAlfabetico ? "Alfabetico" : "Por registro"}
                      </span>
                    </label>
                  </td>
                </tr>
              );
            })}

            {usuariosFiltrados.length === 0 && (
              <tr>
                <td colSpan="5">No hay jefes para configurar</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
