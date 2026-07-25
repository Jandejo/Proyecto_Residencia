import { useEffect, useState } from "react";
import { getHerramientas } from "../../services/toolService";

export default function HerramientasJefe() {

  const [herramientas, setHerramientas] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    cargar();
  }, []);

  const cargar = async () => {
    try {
      const data = await getHerramientas();
      setHerramientas(data);
    } catch (err) {
      alert("Error cargando herramientas");
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <p>Cargando...</p>;

  return (
    <div className="card">

      <h2>Herramientas</h2>

      <table className="table">

        <thead>
          <tr>
            <th>Nombre</th>
            <th>Total</th>
            <th>Disponibles</th>
            <th>Prestadas</th>
            <th>Estado</th>
            <th>Descripción</th>
          </tr>
        </thead>

        <tbody>

          {herramientas.map(h => (
            <tr key={h.id}>
              <td>{h.nombre}</td>
              <td>{h.cantidad_total}</td>
              <td>{h.cantidad_disponible}</td>
              <td>{h.prestadas}</td>

              <td>
                <span className={`badge ${h.estado}`}>
                  {h.estado}
                </span>
              </td>

              <td>{h.descripcion || "-"}</td>
            </tr>
          ))}

          {herramientas.length === 0 && (
            <tr>
              <td colSpan="6">No hay herramientas registradas</td>
            </tr>
          )}

        </tbody>

      </table>

    </div>
  );
}