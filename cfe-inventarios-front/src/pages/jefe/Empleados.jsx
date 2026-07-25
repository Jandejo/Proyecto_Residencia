import { useEffect, useState } from "react";
import { getUser } from "../../services/userService";

export default function EmpleadosJefe() {
  const [empleados, setEmpleados] = useState([]);

  useEffect(() => {
    cargar();
  }, []);

  const cargar = async () => {
    const data = await getUser("trabajador");
    setEmpleados(data);
  };

  return (
    <div className="card">
      <h2>Empleados</h2>

      <table className="table">
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Puesto</th>
            <th>Zona</th>
            <th>Líder</th>
          </tr>
        </thead>

        <tbody>
          {empleados.map((e) => (
            <tr key={e.id}>
              <td>{e.nombre}</td>
              <td>{e.puesto || "—"}</td>
              <td>{e.zona || "—"}</td>
              <td>{e.jefe || "—"}</td>
            </tr>
          ))}

          {empleados.length === 0 && (
            <tr>
              <td colSpan="4">No hay empleados registrados</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}