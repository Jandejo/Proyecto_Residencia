import { useEffect, useMemo, useState } from "react";
import {
  FaBoxOpen,
  FaCheckCircle,
  FaExclamationTriangle,
  FaTools
} from "react-icons/fa";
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
import { getAdquisiciones } from "../../services/adquisicionesService";
import { getTodasAsignaciones } from "../../services/asignacionesService";
import { getHerramientas } from "../../services/toolService";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend
);

const chartColors = {
  green: "#0b6e4f",
  blue: "#2563eb",
  amber: "#f59e0b",
  red: "#dc2626",
  gray: "#d9e5df"
};

const barOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      display: false
    },
    tooltip: {
      backgroundColor: "#0f172a",
      padding: 12
    }
  },
  scales: {
    x: {
      grid: {
        display: false
      },
      ticks: {
        color: "#64748b"
      }
    },
    y: {
      beginAtZero: true,
      grid: {
        color: "#edf2f7"
      },
      ticks: {
        precision: 0,
        color: "#64748b"
      }
    }
  }
};

const horizontalBarOptions = {
  ...barOptions,
  indexAxis: "y",
  scales: {
    x: {
      beginAtZero: true,
      grid: {
        color: "#edf2f7"
      },
      ticks: {
        precision: 0,
        color: "#64748b"
      }
    },
    y: {
      grid: {
        display: false
      },
      ticks: {
        color: "#64748b"
      }
    }
  }
};

const doughnutOptions = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: "68%",
  plugins: {
    legend: {
      position: "bottom",
      labels: {
        boxWidth: 12,
        color: "#334155",
        padding: 18
      }
    },
    tooltip: {
      backgroundColor: "#0f172a",
      padding: 12
    }
  }
};

const toNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const getPrestadas = (herramienta) => {
  const prestadas = toNumber(herramienta.prestadas);
  const calculadas =
    toNumber(herramienta.cantidad_total) -
    toNumber(herramienta.cantidad_disponible);

  return Math.max(prestadas || calculadas, 0);
};

const hasIncidencia = (asignacion) =>
  Boolean(String(asignacion.nota || "").trim());

const buildBarData = (labels, data, label, color) => ({
  labels: labels.length ? labels : ["Sin datos"],
  datasets: [
    {
      label,
      data: data.length ? data : [0],
      backgroundColor: color,
      borderRadius: 8,
      maxBarThickness: 42
    }
  ]
});

export default function AdminDashboard() {
  const [herramientas, setHerramientas] = useState([]);
  const [asignaciones, setAsignaciones] = useState([]);
  const [adquisiciones, setAdquisiciones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let activo = true;

    const cargarDashboard = async () => {
      setLoading(true);
      setError("");

      const [herramientasResult, asignacionesResult, adquisicionesResult] =
        await Promise.allSettled([
          getHerramientas(),
          getTodasAsignaciones(),
          getAdquisiciones()
        ]);

      if (!activo) return;

      const errores = [];

      if (herramientasResult.status === "fulfilled") {
        setHerramientas(
          Array.isArray(herramientasResult.value)
            ? herramientasResult.value
            : []
        );
      } else {
        errores.push("herramientas");
      }

      if (asignacionesResult.status === "fulfilled") {
        setAsignaciones(
          Array.isArray(asignacionesResult.value)
            ? asignacionesResult.value
            : []
        );
      } else {
        errores.push("préstamos");
      }

      if (adquisicionesResult.status === "fulfilled") {
        setAdquisiciones(
          Array.isArray(adquisicionesResult.value)
            ? adquisicionesResult.value
            : []
        );
      } else {
        errores.push("adquisiciones");
      }

      if (errores.length) {
        setError(`No se pudieron cargar: ${errores.join(" y ")}.`);
      }

      setLoading(false);
    };

    cargarDashboard();

    return () => {
      activo = false;
    };
  }, []);

  const metricas = useMemo(() => {
    const totalPrestadas = herramientas.reduce(
      (acc, herramienta) => acc + getPrestadas(herramienta),
      0
    );

    const totalDisponibles = herramientas.reduce(
      (acc, herramienta) =>
        acc + toNumber(herramienta.cantidad_disponible),
      0
    );

    const totalInventario = herramientas.reduce(
      (acc, herramienta) => acc + toNumber(herramienta.cantidad_total),
      0
    );

    const totalIncidencias = asignaciones.filter(hasIncidencia).length;
    const prestamosSinIncidencia = Math.max(
      asignaciones.length - totalIncidencias,
      0
    );

    const herramientasPrestadas = [...herramientas]
      .map((herramienta) => ({
        nombre: herramienta.nombre,
        cantidad: getPrestadas(herramienta)
      }))
      .filter((herramienta) => herramienta.cantidad > 0)
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, 6);

    const herramientasDisponibles = [...herramientas]
      .map((herramienta) => ({
        nombre: herramienta.nombre,
        cantidad: toNumber(herramienta.cantidad_disponible)
      }))
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, 6);

    const comprasRecientes = adquisiciones
      .flatMap((compra) =>
        (compra.herramientas || []).map((herramienta) => ({
          ...herramienta,
          fecha_compra: compra.fecha_compra,
          factura: compra.numero_factura
        }))
      )
      .sort((a, b) => new Date(b.fecha_compra) - new Date(a.fecha_compra))
      .slice(0, 5);

    const herramientasRecientes = comprasRecientes.length
      ? comprasRecientes
      : [...herramientas]
          .sort((a, b) => toNumber(b.id) - toNumber(a.id))
          .slice(0, 5);

    const totalAdquiridasRecientes = herramientasRecientes.reduce(
      (acc, herramienta) =>
        acc + toNumber(herramienta.cantidad || herramienta.cantidad_total),
      0
    );

    return {
      totalPrestadas,
      totalDisponibles,
      totalInventario,
      totalIncidencias,
      prestamosSinIncidencia,
      totalAdquiridasRecientes,
      herramientasPrestadas,
      herramientasDisponibles,
      herramientasRecientes
    };
  }, [herramientas, asignaciones, adquisiciones]);

  const incidenciasData = asignaciones.length
    ? {
        labels: ["Con incidencia", "Sin incidencia"],
        datasets: [
          {
            data: [
              metricas.totalIncidencias,
              metricas.prestamosSinIncidencia
            ],
            backgroundColor: [chartColors.red, chartColors.gray],
            borderWidth: 0
          }
        ]
      }
    : {
        labels: ["Sin registros"],
        datasets: [
          {
            data: [1],
            backgroundColor: [chartColors.gray],
            borderWidth: 0
          }
        ]
      };

  const prestadasData = buildBarData(
    metricas.herramientasPrestadas.map((herramienta) => herramienta.nombre),
    metricas.herramientasPrestadas.map((herramienta) => herramienta.cantidad),
    "Herramientas prestadas",
    chartColors.green
  );

  const disponiblesData = buildBarData(
    metricas.herramientasDisponibles.map((herramienta) => herramienta.nombre),
    metricas.herramientasDisponibles.map((herramienta) => herramienta.cantidad),
    "Herramientas disponibles",
    chartColors.blue
  );

  const recientesData = buildBarData(
    metricas.herramientasRecientes.map((herramienta) => herramienta.nombre),
    metricas.herramientasRecientes.map((herramienta) =>
      toNumber(herramienta.cantidad || herramienta.cantidad_total)
    ),
    "Cantidad adquirida",
    chartColors.amber
  );

  const ultimaActualizacion = asignaciones[0]?.fecha
    ? new Intl.DateTimeFormat("es-MX", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      }).format(new Date(asignaciones[0].fecha))
    : "Sin préstamos";

  const kpis = [
    {
      title: "Incidencias reportadas",
      value: metricas.totalIncidencias,
      detail: "préstamos con nota",
      Icon: FaExclamationTriangle,
      tone: "red"
    },
    {
      title: "Herramientas prestadas",
      value: metricas.totalPrestadas,
      detail: "unidades fuera de almacén",
      Icon: FaTools,
      tone: "green"
    },
    {
      title: "Herramientas disponibles",
      value: metricas.totalDisponibles,
      detail: `${metricas.totalInventario} unidades registradas`,
      Icon: FaCheckCircle,
      tone: "blue"
    },
    {
      title: "Adquiridas recientemente",
      value: metricas.totalAdquiridasRecientes,
      detail: "unidades en últimas compras",
      Icon: FaBoxOpen,
      tone: "amber"
    }
  ];

  return (
    <section className="admin-dashboard">
      <div className="admin-dashboard-header">
        <div>
          <span className="admin-dashboard-eyebrow">Resumen operativo</span>
          <h2>Dashboard Administrador</h2>
          <p>
            Indicadores generales para supervisar incidencias, préstamos e
            inventario de herramientas.
          </p>
        </div>

        <div className="admin-dashboard-status">
          <span>{loading ? "Actualizando" : "Último movimiento"}</span>
          <strong>{loading ? "Cargando datos" : ultimaActualizacion}</strong>
        </div>
      </div>

      {error && <div className="dashboard-alert">{error}</div>}

      <div className="admin-kpi-grid">
        {kpis.map((kpi) => {
          const KpiIcon = kpi.Icon;

          return (
            <article className={`admin-kpi-card ${kpi.tone}`} key={kpi.title}>
              <div>
                <span>{kpi.title}</span>
                <strong>{kpi.value}</strong>
                <p>{kpi.detail}</p>
              </div>
              <KpiIcon className="admin-kpi-icon" />
            </article>
          );
        })}
      </div>

      <div className="admin-chart-grid">
        <article className="admin-chart-card">
          <div className="admin-chart-heading">
            <div>
              <h3>Incidencias reportadas</h3>
              <p>{metricas.totalIncidencias} préstamos con incidencia</p>
            </div>
          </div>
          <div className="admin-chart-wrap doughnut">
            <Doughnut data={incidenciasData} options={doughnutOptions} />
          </div>
        </article>

        <article className="admin-chart-card">
          <div className="admin-chart-heading">
            <div>
              <h3>Herramientas prestadas</h3>
              <p>{metricas.totalPrestadas} unidades actualmente prestadas</p>
            </div>
          </div>
          <div className="admin-chart-wrap">
            <Bar data={prestadasData} options={barOptions} />
          </div>
        </article>

        <article className="admin-chart-card">
          <div className="admin-chart-heading">
            <div>
              <h3>Herramientas disponibles</h3>
              <p>{metricas.totalDisponibles} unidades listas para préstamo</p>
            </div>
          </div>
          <div className="admin-chart-wrap">
            <Bar data={disponiblesData} options={horizontalBarOptions} />
          </div>
        </article>

        <article className="admin-chart-card">
          <div className="admin-chart-heading">
            <div>
              <h3>Herramientas adquiridas recientemente</h3>
              <p>{metricas.herramientasRecientes.length} compras más recientes</p>
            </div>
          </div>
          <div className="admin-chart-wrap">
            <Bar data={recientesData} options={barOptions} />
          </div>
        </article>
      </div>
    </section>
  );
}
