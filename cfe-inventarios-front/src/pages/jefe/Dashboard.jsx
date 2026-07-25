import { useEffect, useState } from "react";
import { getPrestamos } from "../../services/asignacionesService";
import { getHerramientas } from "../../services/toolService";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend
} from "chart.js";

import { Bar, Doughnut } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend
);

export default function Dashboard() {

  const [prestamos, setPrestamos] = useState([]);
  const [herramientas, setHerramientas] = useState([]);

  useEffect(() => {
    cargar();
  }, []);

  const cargar = async () => {

    const jefe = JSON.parse(localStorage.getItem("user"));

    if (!jefe?.id) {
      console.error("No hay jefe logueado");
      return;
    }

    const [loans, tools] = await Promise.all([
      getPrestamos(jefe.id),
      getHerramientas()
    ]);

    setPrestamos(loans);
    setHerramientas(tools);
  };


  const totalPrestamos = prestamos.length;

  const herramientasPrestadas = herramientas.reduce(
    (acc, h) => acc + Number(h.prestadas || 0),
    0
  );

  const totalHerramientas = herramientas.reduce(
    (acc, h) => acc + Number(h.cantidad_total || 0),
    0
  );


  const herramientasConteo = {};

  prestamos.forEach(p => {

    if (Array.isArray(p.herramientas)) {

      p.herramientas.forEach(h => {

        const nombre = h.split(" x")[0];

        herramientasConteo[nombre] =
          (herramientasConteo[nombre] || 0) + 1;

      });

    }

  });


  const trabajadoresConteo = {};

  prestamos.forEach(p => {

    trabajadoresConteo[p.trabajador] =
      (trabajadoresConteo[p.trabajador] || 0) + 1;

  });


  const herramientasData = {
    labels: Object.keys(herramientasConteo),
    datasets: [
      {
        label: "Herramientas prestadas",
        data: Object.values(herramientasConteo),
        backgroundColor: "#0b6e4f"
      }
    ]
  };


  const trabajadoresData = {
    labels: Object.keys(trabajadoresConteo),
    datasets: [
      {
        label: "Préstamos por trabajador",
        data: Object.values(trabajadoresConteo),
        backgroundColor: [
          "#0b6e4f",
          "#27ae60",
          "#16a085",
          "#2ecc71",
          "#1abc9c"
        ]
      }
    ]
  };


  const stockBajo = herramientas.filter(
    h => Number(h.cantidad_disponible) <= 3
  );


  return (
    <div>

      <h2 style={{ marginBottom: "20px" }}>
        Dashboard Líder
      </h2>


      <div className="dashboard-grid">

        <div className="kpi-card">
          <h3>Total préstamos</h3>
          <p>{totalPrestamos}</p>
        </div>

        <div className="kpi-card">
          <h3>Herramientas prestadas</h3>
          <p>{herramientasPrestadas}</p>
        </div>

        <div className="kpi-card">
          <h3>Inventario total</h3>
          <p>{totalHerramientas}</p>
        </div>

      </div>


      <div className="dashboard-charts">

        <div className="chart-card">
          <h3>Herramientas más prestadas</h3>
          <Bar data={herramientasData} />
        </div>

        <div className="chart-card">
          <h3>Préstamos por trabajador</h3>
          <Doughnut data={trabajadoresData} />
        </div>

      </div>


      <div className="card">

        <h3>⚠ Herramientas con stock bajo</h3>

        {stockBajo.length === 0 && (
          <p>No hay herramientas con stock bajo</p>
        )}

        {stockBajo.map(h => (

          <div
            key={h.id}
            style={{
              padding: "8px",
              background: "#fff3cd",
              marginBottom: "5px",
              borderRadius: "6px"
            }}
          >
            {h.nombre} — stock disponible: {h.cantidad_disponible}
          </div>

        ))}

      </div>

    </div>
  );
}