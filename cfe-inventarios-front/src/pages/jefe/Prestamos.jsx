import { useEffect, useState } from "react";
import { getUser } from "../../services/userService";
import { getHerramientas } from "../../services/toolService";
import "../../styles/jefe.css";
import { FaEye } from 'react-icons/fa';

import {
  crearPrestamo,
  getPrestamos,
  cerrarAsignacion
} from "../../services/asignacionesService";

import { generarReporte } from "../../services/reportesService";

export default function PrestamosJefe() {

  const [trabajadores, setTrabajadores] = useState([]);
  const [herramientas, setHerramientas] = useState([]);
  const [prestamos, setPrestamos] = useState([]);
  const [loading, setLoading] = useState(false);

  const [trabajadorId, setTrabajadorId] = useState("");
  const [cantidades, setCantidades] = useState({});
  const [nota, setNota] = useState("");
  const [selectedPrestamo, setSelectedPrestamo] = useState(null); // devolver
  const [viewPrestamo, setViewPrestamo] = useState(null); // detalles
  const [herramientasRecibidas, setHerramientasRecibidas] = useState({});

  useEffect(() => {
    cargarDatos();
  }, []);

  const cargarDatos = async () => {

    const jefe = JSON.parse(localStorage.getItem("user"));

    const [users, tools, loans] = await Promise.all([
      getUser("trabajador"),
      getHerramientas(),
      getPrestamos(jefe.id)
    ]);

    setTrabajadores(users);
    setHerramientas(tools);
    setPrestamos(loans);
  };

  const cambiarCantidad = (id, valor, stock) => {

    const cantidad = Number(valor);

    if (cantidad > stock) {
      return alert("No hay suficiente stock disponible");
    }

    setCantidades({
      ...cantidades,
      [id]: cantidad
    });
  };

  const obtenerHerramientasRecepcion = (prestamo) => {
    if (Array.isArray(prestamo?.herramientas_detalle)) {
      return prestamo.herramientas_detalle;
    }

    if (!Array.isArray(prestamo?.herramientas)) {
      return [];
    }

    return prestamo.herramientas.map((texto, index) => ({
      detalle_id: `sin-id-${index}`,
      nombre: texto,
      cantidad: 1
    }));
  };

  const abrirRecepcion = (prestamo) => {
    const herramientasPrestamo = obtenerHerramientasRecepcion(prestamo);

    setSelectedPrestamo(prestamo);
    setNota("");
    setHerramientasRecibidas(
      herramientasPrestamo.reduce((acc, herramienta) => ({
        ...acc,
        [herramienta.detalle_id]: Number(herramienta.cantidad || 0)
      }), {})
    );
  };

  const cerrarModalRecepcion = () => {
    setSelectedPrestamo(null);
    setNota("");
    setHerramientasRecibidas({});
  };

  const cambiarCantidadRecibida = (detalleId, valor, cantidadPrestada) => {
    const cantidad = Math.max(
      0,
      Math.min(Number(cantidadPrestada), Number(valor || 0))
    );

    setHerramientasRecibidas((prev) => ({
      ...prev,
      [detalleId]: cantidad
    }));
  };

  const marcarRecepcionCompleta = () => {
    setHerramientasRecibidas(
      herramientasRecepcionActual.reduce((acc, herramienta) => ({
        ...acc,
        [herramienta.detalle_id]: Number(herramienta.cantidad || 0)
      }), {})
    );
  };

  const marcarRecepcionNinguna = () => {
    setHerramientasRecibidas(
      herramientasRecepcionActual.reduce((acc, herramienta) => ({
        ...acc,
        [herramienta.detalle_id]: 0
      }), {})
    );
  };

  // ============================
  // AUTORIZAR PRÉSTAMO
  // ============================
  const autorizar = async () => {

    if (loading) return;

    const herramientasPrestadas = Object.entries(cantidades)
      .filter(([id, cantidad]) => cantidad > 0)
      .map(([id, cantidad]) => ({
        herramienta_id: id,
        cantidad
      }));

    if (!trabajadorId || herramientasPrestadas.length === 0) {
      return alert("Selecciona trabajador y herramientas");
    }

    const jefe = JSON.parse(localStorage.getItem("user"));

    if (!jefe) {
      return alert("No hay usuario logueado");
    }

    setLoading(true);

    try {
      const res = await crearPrestamo({
        trabajador_id: trabajadorId,
        herramientas: herramientasPrestadas,
        jefe_id: jefe.id
      });

      const asignacionId = res.asignacionId;

      await generarReporte({
        asignacion_id: asignacionId,
        tipo: "prestamo"
      });

      await cargarDatos();

      setCantidades({});
      setTrabajadorId("");

      alert("Préstamo autorizado y reporte generado");

    } catch (error) {
      console.error(error);
      alert("Ocurrió un error al autorizar el préstamo");
    }

    setLoading(false);
  };

  const descargarReporte = (nombreArchivo) => {
    if (!nombreArchivo) {
      alert("No hay reporte generado");
      return;
    }

    const url = `http://localhost:3000/reportes/descargar/${encodeURIComponent(nombreArchivo)}`;

    console.log("ABRIENDO:", url);

    window.open(url, "_blank");
  };

  // ============================
  // DEVOLVER HERRAMIENTA
  // ============================
  const devolver = async () => {

    if (!selectedPrestamo) return;

    const herramientasPrestamo = obtenerHerramientasRecepcion(selectedPrestamo);
    const hayIncidencia = herramientasPrestamo.some(
      (herramienta) =>
        Number(herramientasRecibidas[herramienta.detalle_id] || 0) <
        Number(herramienta.cantidad || 0)
    );

    if (hayIncidencia && !nota.trim()) {
      return alert("Hay herramientas sin entregar. Describe la incidencia para continuar.");
    }

    const herramientasRecibidasPayload = herramientasPrestamo
      .map((herramienta) => ({
        detalle_id: herramienta.detalle_id,
        cantidad_recibida: Number(herramientasRecibidas[herramienta.detalle_id] || 0)
      }))
      .filter((herramienta) => Number.isInteger(Number(herramienta.detalle_id)));

    await cerrarAsignacion(selectedPrestamo.id, {
      nota,
      herramientas_recibidas: herramientasRecibidasPayload
    });

    await generarReporte({
      asignacion_id: selectedPrestamo.id,
      tipo: "devolucion",
      nota: nota
    });

    setNota("");
    setSelectedPrestamo(null);
    setHerramientasRecibidas({});

    await cargarDatos();

    alert("Devolución registrada y reporte generado");
  };

  // ============================
  // COLORES DINÁMICOS
  // ============================
  const getRowClass = (p) => {
    if (!p.estado) return "";

    const estado = p.estado.trim().toLowerCase();

    if (estado === "activo") return "row-activo";

    return p.nota ? "row-devuelto-warning" : "row-devuelto";
  };

  const formatFecha = (fecha) => {
    if (!fecha) return "";

    const d = new Date(fecha);

    return d.toLocaleString("es-MX", {
      timeZone: "America/Mexico_City",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true
    });
  };

  const herramientasRecepcionActual = selectedPrestamo
    ? obtenerHerramientasRecepcion(selectedPrestamo)
    : [];

  const hayIncidenciaRecepcion = herramientasRecepcionActual.some(
    (herramienta) =>
      Number(herramientasRecibidas[herramienta.detalle_id] || 0) <
      Number(herramienta.cantidad || 0)
  );
  const totalPiezasPrestadas = herramientasRecepcionActual.reduce(
    (acc, herramienta) => acc + Number(herramienta.cantidad || 0),
    0
  );
  const totalPiezasRecibidas = herramientasRecepcionActual.reduce(
    (acc, herramienta) =>
      acc + Number(herramientasRecibidas[herramienta.detalle_id] || 0),
    0
  );
  const totalPiezasFaltantes = Math.max(
    0,
    totalPiezasPrestadas - totalPiezasRecibidas
  );

  return (
    <div className="card">

      <h2>Autorizar Préstamo</h2>

      <div style={{ marginBottom: "20px" }}>
        <select
          value={trabajadorId}
          onChange={e => setTrabajadorId(e.target.value)}
        >
          <option value="">-- Selecciona trabajador --</option>

          {trabajadores.map(t => (
            <option key={t.id} value={t.id}>
              {t.nombre}
            </option>
          ))}
        </select>
      </div>

      <h3>Seleccionar herramientas</h3>

      <table className="table">
        <thead>
          <tr>
            <th>Herramienta</th>
            <th>Disponibles</th>
            <th>Cantidad</th>
          </tr>
        </thead>

        <tbody>
          {herramientas.map(h => (
            <tr key={h.id}>
              <td>{h.nombre}</td>
              <td>{h.cantidad_disponible}</td>
              <td>
                <input
                  type="number"
                  min="0"
                  max={h.cantidad_disponible}
                  value={cantidades[h.id] || ""}
                  onChange={e =>
                    cambiarCantidad(
                      h.id,
                      e.target.value,
                      h.cantidad_disponible
                    )
                  }
                  style={{ width: "80px" }}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <button
        className="btn btn-add"
        style={{ marginTop: "15px" }}
        onClick={autorizar}
        disabled={loading}
      >
        {loading ? "Procesando..." : "Autorizar préstamo"}
      </button>

      <hr style={{ margin: "30px 0" }} />

      <h3>Préstamos realizados</h3>

      <table className="table">
        <thead>
          <tr>
            <th>Trabajador</th>
            <th>Herramientas</th>
            <th>Fecha</th>
            <th>Estado</th>
            <th>Detalles</th>
            <th>Acción</th>
          </tr>
        </thead>

        <tbody>

         {prestamos.map(p => {

          console.log("RAW BACKEND:", p.fecha);
          console.log("DATE OBJECT:", new Date(p.fecha));
          console.log("MX FORMAT:", formatFecha(p.fecha));
          console.log("UTC STRING:", new Date(p.fecha).toUTCString());

          return (
            <tr key={p.id} className={getRowClass(p)}>

              <td>{p.trabajador}</td>

              <td>
                {Array.isArray(p.herramientas)
                  ? p.herramientas.join(", ")
                  : p.herramientas}
              </td>

              <td>
                {formatFecha(p.fecha)}
              </td>

              <td>
                {p.estado?.toLowerCase() === "activo"
                  ? "Prestado"
                  : p.nota
                    ? "Incidencia"
                    : "Devuelto"}
              </td>

              <td>
                <span
                  style={{
                    display: 'inline-block',
                    width: '100%',
                    textAlign: 'left',
                    cursor: 'pointer'
                  }}
                  onClick={() => setViewPrestamo(p)}
                >
                  <FaEye />
                </span>
              </td>

              <td>
                {p.estado === "activo" && (
                  <button
                    className="btn btn-delete"
                    onClick={() => abrirRecepcion(p)}
                  >
                    Devolver
                  </button>
                )}
              </td>

            </tr>
          );
        })}

        </tbody>
      </table>

      {viewPrestamo && (
        <div className="modal">
          <div className="modal-content">

            <h3>Detalles del préstamo</h3>

            <p><strong>Trabajador:</strong> {viewPrestamo.trabajador}</p>

            <p><strong>Herramientas:</strong> {
              Array.isArray(viewPrestamo.herramientas)
                ? viewPrestamo.herramientas.join(", ")
                : viewPrestamo.herramientas
            }</p>

            <p><strong>Fecha:</strong> {formatFecha(viewPrestamo.fecha)}</p>

            <p><strong>Estado:</strong> {
              viewPrestamo.estado?.toLowerCase() === "activo"
                ? "Prestado"
                : viewPrestamo.nota
                  ? "Incidencia"
                  : "Devuelto"
            }</p>

            <p><strong>Nota:</strong> {
              viewPrestamo.nota || "Sin incidencias"
            }</p>

           <button
              className="btn btn-add"
              //disabled={!viewPrestamo?.reporte_pdf}
              onClick={() => {
                console.log("CLICK PDF:", viewPrestamo?.reporte_pdf);
                console.log("view prestamo: ", viewPrestamo);
                descargarReporte(viewPrestamo.reporte_pdf);
              }}
            >
              Descargar reporte
            </button>

            <button
              className="btn"
              onClick={() => setViewPrestamo(null)}
            >
              Cerrar
            </button>

          </div>
        </div>
      )}

      {/* ========================= */}
      {/* MODAL DEVOLUCIÓN */}
      {/* ========================= */}

      {selectedPrestamo && (
        <div className="modal">

          <div className="modal-content recepcion-modal">

            <h3>Registrar devolución</h3>

            <p className="modal-help">
              Marca las herramientas unitarias y captura la cantidad recibida cuando sean varias piezas.
            </p>

            <p className="modal-help" hidden>
              Marca las herramientas que fueron entregadas físicamente.
            </p>

            <div className="recepcion-summary-row">
              <div className="recepcion-summary-pill">
                <span>Herramientas</span>
                <strong>{herramientasRecepcionActual.length}</strong>
              </div>

              <div className="recepcion-summary-pill">
                <span>Recibidas</span>
                <strong>{totalPiezasRecibidas}/{totalPiezasPrestadas}</strong>
              </div>

              <div className={totalPiezasFaltantes > 0 ? "recepcion-summary-pill danger" : "recepcion-summary-pill"}>
                <span>Faltantes</span>
                <strong>{totalPiezasFaltantes}</strong>
              </div>
            </div>

            <div className="recepcion-bulk-actions">
              <button type="button" onClick={marcarRecepcionCompleta}>
                Todo completo
              </button>

              <button type="button" onClick={marcarRecepcionNinguna}>
                Nada entregado
              </button>
            </div>

            <div className="recepcion-checklist">
              {herramientasRecepcionActual.map((herramienta) => {
                const cantidadPrestada = Number(herramienta.cantidad || 0);
                const cantidadRecibida = Number(
                  herramientasRecibidas[herramienta.detalle_id] || 0
                );
                const faltantes = cantidadPrestada - cantidadRecibida;
                const esCompleta = cantidadRecibida === cantidadPrestada;
                const esParcial =
                  cantidadRecibida > 0 && cantidadRecibida < cantidadPrestada;
                const esNinguna = cantidadRecibida === 0;

                if (cantidadPrestada === 1) {
                  return (
                    <div
                      className="recepcion-choice-item"
                      key={herramienta.detalle_id}
                    >
                      <div className="recepcion-choice-heading">
                        <span>{herramienta.nombre}</span>
                        <strong>Prestada: 1</strong>
                      </div>

                      <div className="recepcion-option-group">
                        <button
                          type="button"
                          className={esCompleta ? "active" : ""}
                          onClick={() =>
                            cambiarCantidadRecibida(
                              herramienta.detalle_id,
                              1,
                              cantidadPrestada
                            )
                          }
                        >
                          Entregada
                        </button>

                        <button
                          type="button"
                          className={esNinguna ? "danger active" : "danger"}
                          onClick={() =>
                            cambiarCantidadRecibida(
                              herramienta.detalle_id,
                              0,
                              cantidadPrestada
                            )
                          }
                        >
                          No entregada
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    className="recepcion-choice-item"
                    key={herramienta.detalle_id}
                  >
                    <div className="recepcion-choice-heading">
                      <span>{herramienta.nombre}</span>
                      <strong>Prestadas: {cantidadPrestada}</strong>
                    </div>

                    <div className="recepcion-option-group wide">
                      <button
                        type="button"
                        className={esCompleta ? "active" : ""}
                        onClick={() =>
                          cambiarCantidadRecibida(
                            herramienta.detalle_id,
                            cantidadPrestada,
                            cantidadPrestada
                          )
                        }
                      >
                        Completa
                      </button>

                      <button
                        type="button"
                        className={esParcial ? "active" : ""}
                        onClick={() =>
                          cambiarCantidadRecibida(
                            herramienta.detalle_id,
                            esParcial ? cantidadRecibida : cantidadPrestada - 1,
                            cantidadPrestada
                          )
                        }
                      >
                        Parcial
                      </button>

                      <button
                        type="button"
                        className={esNinguna ? "danger active" : "danger"}
                        onClick={() =>
                          cambiarCantidadRecibida(
                            herramienta.detalle_id,
                            0,
                            cantidadPrestada
                          )
                        }
                      >
                        Ninguna
                      </button>
                    </div>

                    {esParcial && (
                      <label className="recepcion-partial-input">
                        Cantidad recibida
                        <input
                          type="number"
                          min="1"
                          max={cantidadPrestada - 1}
                          value={cantidadRecibida}
                          onChange={(e) =>
                            cambiarCantidadRecibida(
                              herramienta.detalle_id,
                              e.target.value,
                              cantidadPrestada
                            )
                          }
                        />
                      </label>
                    )}

                    {faltantes > 0 && (
                      <small>Faltan {faltantes}</small>
                    )}
                  </div>
                );
              })}
            </div>

            {hayIncidenciaRecepcion && (
              <div className="incidencia-alert">
                Incidencia: faltan {totalPiezasFaltantes} piezas. Describe lo ocurrido antes de continuar.
              </div>
            )}

            <textarea
              placeholder={
                hayIncidenciaRecepcion
                  ? "Describe la incidencia"
                  : "Observaciones de recepción (opcional)"
              }
              value={nota}
              onChange={e => setNota(e.target.value)}
              required={hayIncidenciaRecepcion}
            />

            <button className="btn btn-add" onClick={devolver}>
              Confirmar devolución
            </button>

            <button
              className="btn"
              onClick={cerrarModalRecepcion}
            >
              Cancelar
            </button>

          </div>

        </div>
      )}

    </div>
  );
}
