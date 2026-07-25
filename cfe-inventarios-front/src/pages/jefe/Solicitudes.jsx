import { useEffect, useState } from "react";
import { getData, saveData } from "../../utils/storage";

export default function Solicitudes() {
  const [herramientas, setHerramientas] = useState([]);

  useEffect(() => {
    setHerramientas(getData("herramientas"));
  }, []);

  const solicitar = (id) => {
    const data = herramientas.map(h =>
      h.id === id ? { ...h, estado: "prestada" } : h
    );

    saveData("herramientas", data);
    setHerramientas(data);
  };

  return (
    <div>
      <h2>Solicitudes</h2>

      {herramientas
        .filter(h => h.estado === "disponible")
        .map(h => (
          <div key={h.id}>
            {h.nombre}
            <button onClick={() => solicitar(h.id)}>Autorizar</button>
          </div>
        ))}
    </div>
  );
}
