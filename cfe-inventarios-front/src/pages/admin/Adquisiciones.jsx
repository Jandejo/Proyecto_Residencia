import { useEffect, useMemo, useState } from "react";
import { FaFileInvoice, FaPlus, FaSave, FaShoppingCart, FaTrash } from "react-icons/fa";
import {
  createAdquisicion,
  getAdquisiciones
} from "../../services/adquisicionesService";
import { getHerramientas } from "../../services/toolService";
import "../../styles/admin.css";

const hoy = new Date().toISOString().slice(0, 10);

const facturaInicial = {
  numero_factura: "",
  proveedor: "",
  fecha_compra: hoy,
  total_factura: "",
  imagen_factura: "",
  observaciones: ""
};

const articuloInicial = {
  herramienta_id: "",
  nombre: "",
  marca: "",
  unidad: "pieza",
  cantidad: "",
  precio_unitario: "",
  imagen_url: "",
  descripcion: ""
};

const formatCurrency = (valor) =>
  new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN"
  }).format(Number(valor || 0));

const formatDate = (valor) => {
  if (!valor) return "Sin fecha";

  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(new Date(valor));
};

export default function Adquisiciones() {
  const [factura, setFactura] = useState(facturaInicial);
  const [articulo, setArticulo] = useState(articuloInicial);
  const [articulos, setArticulos] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [herramientas, setHerramientas] = useState([]);
  const [loading, setLoading] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const cargar = async () => {
    setLoading(true);

    try {
      const [comprasData, herramientasData] = await Promise.all([
        getAdquisiciones(),
        getHerramientas()
      ]);

      setHistorial(Array.isArray(comprasData) ? comprasData : []);
      setHerramientas(Array.isArray(herramientasData) ? herramientasData : []);
    } catch (error) {
      alert(error.response?.data?.error || "Error cargando adquisiciones");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const totalCalculado = useMemo(
    () =>
      articulos.reduce(
        (acc, item) =>
          acc + Number(item.cantidad || 0) * Number(item.precio_unitario || 0),
        0
      ),
    [articulos]
  );

  const handleFacturaChange = (campo, valor) => {
    setFactura((prev) => ({
      ...prev,
      [campo]: valor
    }));
  };

  const handleArticuloChange = (campo, valor) => {
    setArticulo((prev) => ({
      ...prev,
      [campo]: valor
    }));
  };

  const seleccionarHerramienta = (id) => {
    if (!id) {
      setArticulo((prev) => ({
        ...articuloInicial,
        cantidad: prev.cantidad,
        precio_unitario: prev.precio_unitario
      }));
      return;
    }

    const seleccionada = herramientas.find((h) => String(h.id) === String(id));

    if (!seleccionada) return;

    setArticulo((prev) => ({
      ...prev,
      herramienta_id: id,
      nombre: seleccionada.nombre || "",
      marca: seleccionada.marca || "",
      unidad: seleccionada.unidad || "pieza",
      imagen_url: seleccionada.imagen_url || "",
      descripcion: seleccionada.descripcion || ""
    }));
  };

  const agregarArticulo = () => {
    if (!articulo.nombre.trim()) {
      return alert("Indica el nombre de la herramienta");
    }

    if (!Number.isInteger(Number(articulo.cantidad)) || Number(articulo.cantidad) <= 0) {
      return alert("La cantidad debe ser un número entero mayor a cero");
    }

    setArticulos((prev) => [
      ...prev,
      {
        ...articulo,
        tempId: Date.now()
      }
    ]);

    setArticulo(articuloInicial);
  };

  const eliminarArticulo = (tempId) => {
    setArticulos((prev) => prev.filter((item) => item.tempId !== tempId));
  };

  const guardarAdquisicion = async () => {
    if (!factura.numero_factura.trim() || !factura.proveedor.trim() || !factura.fecha_compra) {
      return alert("Factura, proveedor y fecha de compra son obligatorios");
    }

    if (articulos.length === 0) {
      return alert("Agrega al menos una herramienta a la compra");
    }

    setGuardando(true);

    try {
      await createAdquisicion({
        ...factura,
        total_factura: factura.total_factura || totalCalculado,
        herramientas: articulos.map((item) => ({
          herramienta_id: item.herramienta_id || null,
          nombre: item.nombre,
          marca: item.marca,
          unidad: item.unidad,
          cantidad: item.cantidad,
          precio_unitario: item.precio_unitario,
          imagen_url: item.imagen_url,
          descripcion: item.descripcion
        }))
      });

      alert("Adquisición registrada correctamente");
      setFactura(facturaInicial);
      setArticulo(articuloInicial);
      setArticulos([]);
      cargar();
    } catch (error) {
      alert(error.response?.data?.error || "Error registrando la adquisición");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="adquisiciones-page">
      <div className="admin-dashboard-header">
        <div>
          <span className="admin-dashboard-eyebrow">Alta de herramientas</span>
          <h2>Adquisiciones</h2>
          <p>
            Registra compras con factura para que el inventario aumente con
            respaldo documental.
          </p>
        </div>
      </div>

      <div className="card acquisition-form-card">
        <div className="section-title-row">
          <FaFileInvoice />
          <h3>Factura de compra</h3>
        </div>

        <div className="invoice-grid">
          <input
            placeholder="Número de factura"
            value={factura.numero_factura}
            onChange={(e) => handleFacturaChange("numero_factura", e.target.value)}
          />

          <input
            placeholder="Proveedor"
            value={factura.proveedor}
            onChange={(e) => handleFacturaChange("proveedor", e.target.value)}
          />

          <input
            type="date"
            value={factura.fecha_compra}
            onChange={(e) => handleFacturaChange("fecha_compra", e.target.value)}
          />

          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="Total factura"
            value={factura.total_factura}
            onChange={(e) => handleFacturaChange("total_factura", e.target.value)}
          />

          <input
            placeholder="URL factura escaneada"
            value={factura.imagen_factura}
            onChange={(e) => handleFacturaChange("imagen_factura", e.target.value)}
          />

          <textarea
            placeholder="Observaciones"
            value={factura.observaciones}
            onChange={(e) => handleFacturaChange("observaciones", e.target.value)}
          />
        </div>

        <div className="section-title-row purchase-section">
          <FaShoppingCart />
          <h3>Herramientas compradas</h3>
        </div>

        <div className="purchase-item-grid">
          <select
            value={articulo.herramienta_id}
            onChange={(e) => seleccionarHerramienta(e.target.value)}
          >
            <option value="">Nueva herramienta</option>
            {herramientas.map((h) => (
              <option key={h.id} value={h.id}>
                {h.nombre} {h.marca ? `- ${h.marca}` : ""}
              </option>
            ))}
          </select>

          <input
            placeholder="Nombre"
            value={articulo.nombre}
            onChange={(e) => handleArticuloChange("nombre", e.target.value)}
          />

          <input
            placeholder="Marca"
            value={articulo.marca}
            onChange={(e) => handleArticuloChange("marca", e.target.value)}
          />

          <input
            placeholder="Unidad"
            value={articulo.unidad}
            onChange={(e) => handleArticuloChange("unidad", e.target.value)}
          />

          <input
            type="number"
            min="1"
            placeholder="Cantidad"
            value={articulo.cantidad}
            onChange={(e) => handleArticuloChange("cantidad", e.target.value)}
          />

          <input
            type="number"
            min="0"
            step="0.01"
            placeholder="Precio unitario"
            value={articulo.precio_unitario}
            onChange={(e) => handleArticuloChange("precio_unitario", e.target.value)}
          />

          <input
            placeholder="URL imagen"
            value={articulo.imagen_url}
            onChange={(e) => handleArticuloChange("imagen_url", e.target.value)}
          />

          <input
            placeholder="Descripción"
            value={articulo.descripcion}
            onChange={(e) => handleArticuloChange("descripcion", e.target.value)}
          />

          <button className="btn btn-add icon-text-btn" onClick={agregarArticulo}>
            <FaPlus />
            Agregar
          </button>
        </div>

        <div className="table-container">
          <table className="table acquisition-items-table">
            <thead>
              <tr>
                <th>Herramienta</th>
                <th>Marca</th>
                <th>Unidad</th>
                <th>Cantidad</th>
                <th>Precio</th>
                <th>Acciones</th>
              </tr>
            </thead>

            <tbody>
              {articulos.map((item) => (
                <tr key={item.tempId}>
                  <td>{item.nombre}</td>
                  <td>{item.marca || "Sin marca"}</td>
                  <td>{item.unidad}</td>
                  <td>{item.cantidad}</td>
                  <td>{formatCurrency(item.precio_unitario)}</td>
                  <td className="actions">
                    <button
                      className="icon-btn delete"
                      onClick={() => eliminarArticulo(item.tempId)}
                      title="Eliminar artículo"
                    >
                      <FaTrash />
                    </button>
                  </td>
                </tr>
              ))}

              {articulos.length === 0 && (
                <tr>
                  <td colSpan="6">No hay herramientas agregadas</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="purchase-summary">
          <strong>Total calculado: {formatCurrency(totalCalculado)}</strong>

          <button
            className="btn btn-save icon-text-btn"
            onClick={guardarAdquisicion}
            disabled={guardando}
          >
            <FaSave />
            {guardando ? "Guardando..." : "Registrar adquisición"}
          </button>
        </div>
      </div>

      <div className="card">
        <div className="section-title-row">
          <FaShoppingCart />
          <h3>Historial de compras</h3>
        </div>

        <div className="table-container">
          <table className="table acquisition-history-table">
            <thead>
              <tr>
                <th>Factura</th>
                <th>Proveedor</th>
                <th>Fecha</th>
                <th>Total</th>
                <th>Herramientas</th>
                <th>Factura digital</th>
              </tr>
            </thead>

            <tbody>
              {historial.map((compra) => (
                <tr key={compra.id}>
                  <td>{compra.numero_factura}</td>
                  <td>{compra.proveedor}</td>
                  <td>{formatDate(compra.fecha_compra)}</td>
                  <td>{formatCurrency(compra.total_factura)}</td>
                  <td>
                    <div className="history-items">
                      {(compra.herramientas || []).map((item) => (
                        <span key={item.id}>
                          {item.nombre} x{item.cantidad}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td>
                    {compra.imagen_factura ? (
                      <a href={compra.imagen_factura} target="_blank" rel="noreferrer">
                        Ver factura
                      </a>
                    ) : (
                      "Sin archivo"
                    )}
                  </td>
                </tr>
              ))}

              {historial.length === 0 && (
                <tr>
                  <td colSpan="6">
                    {loading ? "Cargando compras..." : "No hay compras registradas"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
