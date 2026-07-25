import {
  useDeferredValue,
  useEffect,
  useMemo,
  useState
} from "react";
import { getUser, createUser, deleteUser, updateUser } from "../../services/userService";
import { getZonas } from "../../services/zonaService";
import { FaTrash, FaSearch, FaPlus, FaTimes, FaEdit } from "react-icons/fa";
import "../../styles/admin.css";

export default function Usuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [zonas, setZonas] = useState([]);
  const [mostrarModal, setMostrarModal] = useState(false);

  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [rol, setRol] = useState("trabajador");
  const [password, setPassword] = useState("");
  const [puesto, setPuesto] = useState("");
  const [zonaId, setZonaId] = useState("");
  const [jefeId, setJefeId] = useState("");

  const [busqueda, setBusqueda] = useState("");
  const [filtroZona, setFiltroZona] = useState("");

  const [editandoId, setEditandoId] = useState(null);
  const busquedaDiferida = useDeferredValue(busqueda);

  useEffect(() => {
    cargarUsuarios();
    cargarZonas();
  }, []);

  useEffect(() => {
    setJefeId("");
    if (rol === "trabajador") {
      setEmail("");
      setPassword("");
    }
  }, [rol]);

  const normalizarTexto = (texto = "") =>
    texto
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();

  const cargarUsuarios = async () => {
    const data = await getUser();
    setUsuarios(data);
  };

  const cargarZonas = async () => {
    const data = await getZonas();
    setZonas(data);
  };

  const editarUsuario = (u) => {
    setEditandoId(u.id);
    setNombre(u.nombre);
    setEmail(u.email || "");
    setRol(u.rol);
    setPuesto(u.puesto || "");
    setZonaId(u.zona_id || "");
    setJefeId(u.jefe_id || "");
    setMostrarModal(true);
  };

  const jefes = useMemo(() => {
    return usuarios.filter(
      (u) =>
        u.rol === "jefe" &&
        String(u.zona_id) === String(zonaId)
    );
  }, [usuarios, zonaId]);

  const limpiarFormulario = () => {
    setNombre("");
    setEmail("");
    setPassword("");
    setPuesto("");
    setZonaId("");
    setJefeId("");
    setRol("trabajador");
  };

  const cerrarModal = () => {
    limpiarFormulario();
    setEditandoId(null);
    setMostrarModal(false);
  };

  const abrirModal = () => {
    limpiarFormulario();
    setEditandoId(null);
    setMostrarModal(true);
  };

  const crearUsuario = async () => {
    if (!nombre || !puesto || !zonaId) {
      return alert("Completa nombre, puesto y zona");
    }

    let data = {
      nombre,
      rol,
      puesto,
      zona_id: Number(zonaId)
    };

    if (rol === "jefe") {
      if (!email || !password) {
        return alert("Correo y contraseña obligatorios");
      }
      data.email = email;
      data.password = password;
    }

    if (rol === "trabajador") {
      if (!jefeId) {
        return alert("Selecciona un jefe");
      }
      data.jefe_id = Number(jefeId);
    }

    if (editandoId) {
      await updateUser(editandoId, data);
    } else {
      await createUser(data);
    }

    await cargarUsuarios();
    cerrarModal();
    setEditandoId(null);
  };

  const eliminarUsuario = async (id) => {
    const confirmar = window.confirm("¿Eliminar usuario?");
    if (!confirmar) return;

    await deleteUser(id);
    cargarUsuarios();
  };

  const usuariosFiltrados = useMemo(() => {
    const ordenRoles = {
      admin: 1,
      jefe: 2,
      trabajador: 3
    };

    const textoBusqueda = normalizarTexto(busquedaDiferida);

    return usuarios
      .filter((u) => {
        const texto = normalizarTexto(
          `${u.nombre} ${u.puesto} ${u.rol} ${u.zona || ""} ${u.jefe || ""}`
        );

        const coincideTexto =
          !textoBusqueda || texto.includes(textoBusqueda);

        const coincideZona =
          !filtroZona || String(u.zona_id) === String(filtroZona);

        return coincideTexto && coincideZona;
      })
      .sort((a, b) => {
        const rolA = ordenRoles[a.rol] || 99;
        const rolB = ordenRoles[b.rol] || 99;

        if (rolA !== rolB) return rolA - rolB;

        return a.nombre.localeCompare(b.nombre, "es", {
          sensitivity: "base"
        });
      });
  }, [usuarios, busquedaDiferida, filtroZona]);

  return (
    <div className="card">
      <div
        className="top-actions"
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: 20,
          gap: 10,
          flexWrap: "wrap"
        }}
      >
        <h2>Gestión de Usuarios</h2>

        <div className="form-row">
          <div style={{ position: "relative" }}>
            <FaSearch
              style={{
                position: "absolute",
                left: 10,
                top: 12,
                color: "#888"
              }}
            />
            <input
              style={{ paddingLeft: 35 }}
              placeholder="Buscar nombre, puesto o rol"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>

          <select
            value={filtroZona}
            onChange={(e) => setFiltroZona(e.target.value)}
          >
            <option value="">Todas las zonas</option>
            {zonas.map((z) => (
              <option key={z.id} value={z.id}>
                {z.nombre}
              </option>
            ))}
          </select>

          <button className="btn btn-add" onClick={abrirModal}>
            <FaPlus /> Crear usuario
          </button>
        </div>
      </div>

      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Email</th>
              <th>Rol</th>
              <th>Puesto</th>
              <th>Zona</th>
              <th>Jefe</th>
              <th>Acciones</th>
            </tr>
          </thead>

          <tbody>
            {usuariosFiltrados.map((u) => (
              <tr key={u.id}>
                <td>{u.nombre}</td>
                <td>{u.email || "-"}</td>
                <td>
                  <span className={`badge ${u.rol}`}>
                    {u.rol.toUpperCase()}
                  </span>
                </td>
                <td>{u.puesto || "-"}</td>
                <td>{u.zona || "-"}</td>
                <td>{u.jefe || "-"}</td>
                <td className="actions">
                    {u.rol !== "admin" && (
                      <div className="actions-container">
                        <button className="icon-btn" onClick={() => editarUsuario(u)}>
                          <FaEdit />
                        </button>

                        <button className="icon-btn delete" onClick={() => eliminarUsuario(u.id)}>
                          <FaTrash />
                        </button>
                      </div>
                    )}
                  </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {mostrarModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{editandoId ? "Editar usuario" : "Crear usuario"}</h3>
            </div>

            <div className="modal-form">
              <input
                placeholder="Nombre"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
              />

              <input
                placeholder="Puesto"
                value={puesto}
                onChange={(e) => setPuesto(e.target.value)}
              />

              <select value={rol} onChange={(e) => setRol(e.target.value)}>
                <option value="trabajador">Trabajador</option>
                <option value="jefe">Jefe</option>
              </select>

              <select
                value={zonaId}
                onChange={(e) => setZonaId(e.target.value)}
              >
                <option value="">Seleccionar zona</option>
                {zonas.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.nombre}
                  </option>
                ))}
              </select>

              {rol === "jefe" && (
                <>
                  <input
                    placeholder="Correo"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />

                  <input
                    type="password"
                    placeholder="Contraseña"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </>
              )}

              {rol === "trabajador" && (
                <select
                  value={jefeId}
                  onChange={(e) => setJefeId(e.target.value)}
                >
                  <option value="">Seleccionar jefe</option>
                  {jefes.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.nombre}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="modal-actions">
              <button className="btn-cancel" onClick={cerrarModal}>
                Cancelar
              </button>
              <button className="btn-save" onClick={crearUsuario}>
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}