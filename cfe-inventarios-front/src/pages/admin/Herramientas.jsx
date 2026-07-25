import { useEffect, useState, useDeferredValue, useMemo } from "react";
import { FaTrash, FaEdit, FaSearch, FaPlus, FaSave, FaTimes } from "react-icons/fa";
import {
  getHerramientas,
  createHerramienta,
  deleteHerramienta,
  updateHerramienta
} from "../../services/toolService";

import "../../styles/admin.css";

const estadosFiltro = [
  { value: "", label: "Todos los estados" },
  { value: "disponible", label: "Disponible" },
  { value: "prestado", label: "Prestada" },
  { value: "incidencia", label: "Con incidencia" }
];

const normalizarTexto = (texto = "") =>
  String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const opcionesUnicas = (items, campo) =>
  [...new Set(
    items
      .map((item) => String(item[campo] || "").trim())
      .filter(Boolean)
  )].sort((a, b) => a.localeCompare(b, "es"));

const obtenerEstado = (herramienta) => {
  if (herramienta.con_incidencia || herramienta.estado === "incidencia") {
    return "incidencia";
  }

  return herramienta.estado || "disponible";
};

export default function Herramientas() {

  const [herramientas, setHerramientas] = useState([]);

  const [nombre, setNombre] = useState("");
  const [cantidadTotal, setCantidadTotal] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [marca, setMarca] = useState("");
  const [unidad, setUnidad] = useState("pieza");
  const [categoria, setCategoria] = useState("");
  const [tipoHerramienta, setTipoHerramienta] = useState("");
  const [ubicacion, setUbicacion] = useState("");
  const [imagenUrl, setImagenUrl] = useState("");
  const [justificacion, setJustificacion] = useState("");
  const [comprobanteUrl, setComprobanteUrl] = useState("");

  const [editando, setEditando] = useState(null);
  const [cantidadOriginal, setCantidadOriginal] = useState("");
  const [modalAbierto, setModalAbierto] = useState(false);

  useEffect(() => {
    cargar();
  }, []);

  const cargar = async () => {
    const data = await getHerramientas();
    setHerramientas(data);
  };

  const limpiarFormulario = () => {
    setNombre("");
    setCantidadTotal("");
    setDescripcion("");
    setMarca("");
    setUnidad("pieza");
    setCategoria("");
    setTipoHerramienta("");
    setUbicacion("");
    setImagenUrl("");
    setJustificacion("");
    setComprobanteUrl("");
    setCantidadOriginal("");
    setEditando(null);
  };

  const limpiar = () => {
    limpiarFormulario();
    setModalAbierto(false);
  };

  const abrirAlta = () => {
    limpiarFormulario();
    setModalAbierto(true);
  };

  const agregar = async () => {

    if (!nombre || !cantidadTotal) {
      return alert("Nombre y cantidad requeridos");
    }

    const altaConInventario = Number(cantidadTotal) > 0;

    if (altaConInventario && (!justificacion.trim() || !comprobanteUrl.trim())) {
      return alert("Para dar de alta inventario manualmente debes agregar justificacion y comprobante");
    }

    try {
      await createHerramienta({
        nombre,
        cantidad_total: cantidadTotal,
        descripcion,
        marca,
        unidad,
        categoria,
        tipo: tipoHerramienta,
        ubicacion,
        imagen_url: imagenUrl,
        justificacion,
        comprobante_url: comprobanteUrl
      });

      cargar();
      limpiar();
    } catch (error) {
      alert(error.response?.data?.error || "Error creando herramienta");
    }
  };

  const editar = (h) => {

    setEditando(h.id);
    setNombre(h.nombre || "");
    setCantidadTotal(h.cantidad_total || "");
    setCantidadOriginal(h.cantidad_total || "");
    setDescripcion(h.descripcion || "");
    setMarca(h.marca || "");
    setUnidad(h.unidad || "pieza");
    setCategoria(h.categoria || "");
    setTipoHerramienta(h.tipo || "");
    setUbicacion(h.ubicacion || "");
    setImagenUrl(h.imagen_url || "");
    setJustificacion("");
    setComprobanteUrl("");
    setModalAbierto(true);
  };

  const [busqueda, setBusqueda] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("");
  const [filtroTipo, setFiltroTipo] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [filtroUbicacion, setFiltroUbicacion] = useState("");
  const busquedaDiferida = useDeferredValue(busqueda);

  const categorias = useMemo(
    () => opcionesUnicas(herramientas, "categoria"),
    [herramientas]
  );

  const tipos = useMemo(
    () => opcionesUnicas(herramientas, "tipo"),
    [herramientas]
  );

  const ubicaciones = useMemo(
    () => opcionesUnicas(herramientas, "ubicacion"),
    [herramientas]
  );

  const herramientasFiltradas = useMemo(() => {
    const textoBusqueda = normalizarTexto(busquedaDiferida);
    const categoriaActiva = normalizarTexto(filtroCategoria);
    const tipoActivo = normalizarTexto(filtroTipo);
    const estadoActivo = normalizarTexto(filtroEstado);
    const ubicacionActiva = normalizarTexto(filtroUbicacion);

    return herramientas.filter((h) => {
      const estado = obtenerEstado(h);
      const texto = normalizarTexto(
        `${h.nombre} ${h.descripcion} ${estado} ${h.marca} ${h.unidad} ${h.categoria} ${h.tipo} ${h.ubicacion}`
      );
      const coincideBusqueda = !textoBusqueda || texto.includes(textoBusqueda);
      const coincideCategoria =
        !categoriaActiva || normalizarTexto(h.categoria) === categoriaActiva;
      const coincideTipo =
        !tipoActivo || normalizarTexto(h.tipo) === tipoActivo;
      const coincideEstado =
        !estadoActivo || normalizarTexto(estado) === estadoActivo;
      const coincideUbicacion =
        !ubicacionActiva || normalizarTexto(h.ubicacion) === ubicacionActiva;

      return (
        coincideBusqueda &&
        coincideCategoria &&
        coincideTipo &&
        coincideEstado &&
        coincideUbicacion
      );
    });
  }, [
    herramientas,
    busquedaDiferida,
    filtroCategoria,
    filtroTipo,
    filtroEstado,
    filtroUbicacion
  ]);

  const cambioInventario =
    editando && Number(cantidadTotal) !== Number(cantidadOriginal);
  const reduccionInventario =
    cambioInventario && Number(cantidadTotal) < Number(cantidadOriginal);
  const altaConInventario =
    !editando && Number(cantidadTotal) > 0;
  const requiereTrazabilidad = cambioInventario || altaConInventario;

  const actualizar = async () => {

    if (cambioInventario && !justificacion.trim()) {
      return alert("Debes justificar el cambio de inventario");
    }

    if (reduccionInventario && !comprobanteUrl.trim()) {
      return alert("Toda disminucion de inventario requiere factura o comprobante");
    }

    try {
      await updateHerramienta(editando, {
        nombre,
        cantidad_total: cantidadTotal,
        descripcion,
        marca,
        unidad,
        categoria,
        tipo: tipoHerramienta,
        ubicacion,
        imagen_url: imagenUrl,
        justificacion,
        comprobante_url: comprobanteUrl
      });

      cargar();
      limpiar();
    } catch (error) {
      alert(error.response?.data?.error || "Error actualizando herramienta");
    }
  };

  const eliminar = async (id) => {

    if (!window.confirm("Eliminar herramienta?")) return;

    await deleteHerramienta(id);
    cargar();
  };

  const limpiarFiltros = () => {
    setBusqueda("");
    setFiltroCategoria("");
    setFiltroTipo("");
    setFiltroEstado("");
    setFiltroUbicacion("");
  };

  const renderEstado = (herramienta) => {
    const estado = obtenerEstado(herramienta);

    if (estado === "incidencia") {
      return <span className="tools-state-incident">Con incidencia</span>;
    }

    if (estado === "prestado") {
      return <span className="tools-state-warning">Parcialmente prestada</span>;
    }

    if (estado === "agotado") {
      return <span className="tools-state-danger">Sin stock</span>;
    }

    return <span className="ok">Disponible</span>;
  };

  return (
    <div className="card">

      <div className="tools-filter-panel">
        <div className="tools-search-field">
          <FaSearch />
          <input
            placeholder="Buscar herramienta..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>

        <select
          value={filtroCategoria}
          onChange={(e) => setFiltroCategoria(e.target.value)}
        >
          <option value="">Todas las categorias</option>
          {categorias.map((opcion) => (
            <option key={opcion} value={opcion}>
              {opcion}
            </option>
          ))}
        </select>

        <select
          value={filtroTipo}
          onChange={(e) => setFiltroTipo(e.target.value)}
        >
          <option value="">Todos los tipos</option>
          {tipos.map((opcion) => (
            <option key={opcion} value={opcion}>
              {opcion}
            </option>
          ))}
        </select>

        <select
          value={filtroEstado}
          onChange={(e) => setFiltroEstado(e.target.value)}
        >
          {estadosFiltro.map((opcion) => (
            <option key={opcion.value} value={opcion.value}>
              {opcion.label}
            </option>
          ))}
        </select>

        <select
          value={filtroUbicacion}
          onChange={(e) => setFiltroUbicacion(e.target.value)}
        >
          <option value="">Todas las ubicaciones</option>
          {ubicaciones.map((opcion) => (
            <option key={opcion} value={opcion}>
              {opcion}
            </option>
          ))}
        </select>

        <button className="btn btn-cancel icon-text-btn" onClick={limpiarFiltros}>
          <FaTimes />
          Limpiar
        </button>
      </div>

      {modalAbierto && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="modal-content tool-modal">
            <div className="modal-header">
              <h3>{editando ? "Editar herramienta" : "Nueva herramienta"}</h3>

              <button className="modal-close" onClick={limpiar} aria-label="Cerrar">
                <FaTimes />
              </button>
            </div>

            <div className="modal-form tool-modal-form">
              <input
                placeholder="Nombre herramienta"
                value={nombre}
                onChange={e => setNombre(e.target.value)}
              />

              <input
                type="number"
                placeholder="Cantidad total"
                value={cantidadTotal}
                onChange={e => setCantidadTotal(e.target.value)}
              />

              <input
                placeholder="Categoria"
                value={categoria}
                onChange={e => setCategoria(e.target.value)}
              />

              <input
                placeholder="Tipo de herramienta"
                value={tipoHerramienta}
                onChange={e => setTipoHerramienta(e.target.value)}
              />

              <input
                placeholder="Marca"
                value={marca}
                onChange={e => setMarca(e.target.value)}
              />

              <input
                placeholder="Unidad"
                value={unidad}
                onChange={e => setUnidad(e.target.value)}
              />

              <input
                placeholder="Ubicacion"
                value={ubicacion}
                onChange={e => setUbicacion(e.target.value)}
              />

              <input
                placeholder="URL imagen"
                value={imagenUrl}
                onChange={e => setImagenUrl(e.target.value)}
              />

              <textarea
                className="modal-field-full"
                placeholder="Descripcion"
                value={descripcion}
                onChange={e => setDescripcion(e.target.value)}
              />

              {requiereTrazabilidad && (
                <>
                  <textarea
                    className="modal-field-full"
                    placeholder="Justificacion del ajuste de inventario"
                    value={justificacion}
                    onChange={e => setJustificacion(e.target.value)}
                  />

                  <input
                    className="modal-field-full"
                    placeholder={
                      reduccionInventario || altaConInventario
                        ? "Factura o comprobante"
                        : "Comprobante (opcional)"
                    }
                    value={comprobanteUrl}
                    onChange={e => setComprobanteUrl(e.target.value)}
                  />
                </>
              )}
            </div>

            <div className="modal-actions">
              <button className="btn btn-cancel icon-text-btn" onClick={limpiar}>
                <FaTimes />
                Cancelar
              </button>

              <button
                className="btn btn-save icon-text-btn"
                onClick={editando ? actualizar : agregar}
              >
                {editando ? <FaSave /> : <FaPlus />}
                {editando ? "Guardar" : "Agregar"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="table-container">

        <table className="table tools-table">

          <thead>
            <tr>
              <th>Imagen</th>
              <th>Herramienta</th>
              <th>Categoria</th>
              <th>Tipo</th>
              <th>Marca</th>
              <th>Unidad</th>
              <th>Ubicacion</th>
              <th>Total</th>
              <th>Disponibles</th>
              <th>Prestadas</th>
              <th>Descripcion</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>

          <tbody>

            {herramientasFiltradas.map(h => (

              <tr key={h.id}>

                <td>
                  {h.imagen_url ? (
                    <img className="tool-thumb" src={h.imagen_url} alt={h.nombre} />
                  ) : (
                    <span className="empty-thumb">Sin imagen</span>
                  )}
                </td>

                <td>{h.nombre}</td>

                <td>{h.categoria || "Sin categoria"}</td>

                <td>{h.tipo || "Sin tipo"}</td>

                <td>{h.marca || "Sin marca"}</td>

                <td>{h.unidad || "pieza"}</td>

                <td>{h.ubicacion || "Sin ubicacion"}</td>

                <td>{h.cantidad_total}</td>

                <td>{h.cantidad_disponible}</td>

                <td>{h.prestadas}</td>

                <td>{h.descripcion}</td>

                <td>{renderEstado(h)}</td>

                <td className="actions">
                  <div className="actions-container">

                    <FaEdit
                      className="icon edit"
                      onClick={() => editar(h)}
                    />

                    <FaTrash
                      className="icon delete"
                      onClick={() => eliminar(h.id)}
                    />

                  </div>
                </td>

              </tr>

            ))}

            {herramientasFiltradas.length === 0 && (
              <tr>
                <td colSpan="13">
                  No hay herramientas registradas
                </td>
              </tr>
            )}

          </tbody>

        </table>

      </div>

    </div>
  );
}
