import { useState } from "react";
import { entregarHerramientas } from "../../services/asignacionesService";

export default function Entrega() {
  const [trabajador, setTrabajador] = useState("");
  const [herramientas, setHerramientas] = useState([]);
  const [mensaje, setMensaje] = useState("");
  const [pdf, setPdf] = useState("");

  const herramientasDisponibles = [
    "Taladro",
    "Pinzas",
    "Casco",
    "Escalera",
    "Multímetro"
  ];

  const toggleHerramienta = (h) => {
    setHerramientas((prev) =>
      prev.includes(h)
        ? prev.filter(x => x !== h)
        : [...prev, h]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const data = await entregarHerramientas({
        jefe: "Líder Área 1",
        trabajador,
        herramientas
      });

      setMensaje("Entrega autorizada correctamente");
      setPdf(data.pdf);

    } catch (error) {
      setMensaje("Error al autorizar entrega");
    }
  };

  return (
    <div>
      <h2>Entrega de Herramientas</h2>

      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Nombre del trabajador"
          value={trabajador}
          onChange={(e) => setTrabajador(e.target.value)}
          required
        />

        <h4>Selecciona herramientas</h4>

        {herramientasDisponibles.map(h => (
          <label key={h} style={{ display: "block" }}>
            <input
              type="checkbox"
              checked={herramientas.includes(h)}
              onChange={() => toggleHerramienta(h)}
            />
            {h}
          </label>
        ))}

        <br />
        <button type="submit">Autorizar Entrega</button>
      </form>

      {mensaje && <p>{mensaje}</p>}

      {pdf && (
        <a href={`http://localhost:3000/${pdf}`} target="_blank">
          📄 Descargar PDF
        </a>
      )}
    </div>
  );
}
