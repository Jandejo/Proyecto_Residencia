import { getData } from "../../utils/storage";

export default function Historial() {
  const herramientas = getData("herramientas");

  return (
    <div>
      <h2>Historial</h2>
      {herramientas.map(h => (
        <div key={h.id}>
          {h.nombre} - {h.estado}
        </div>
      ))}
    </div>
  );
}
