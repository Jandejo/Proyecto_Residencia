import { useState } from "react";
import { subirPlantilla } from "../../services/reportesService.js";

export default function Reportes() {

  const [archivo, setArchivo] = useState(null);

  const handleUpload = async () => {

    if (!archivo) return alert("Selecciona un archivo");

    const formData = new FormData();
    formData.append("file", archivo);

    await subirPlantilla(formData);

    alert("Plantilla subida correctamente");
  };

  return (
    <div className="card">

      <h2>Subir plantilla de reporte</h2>

      <input
        type="file"
        accept=".docx,.pdf"
        onChange={e => setArchivo(e.target.files[0])}
      />

      <button className="btn btn-add" onClick={handleUpload}>
        Subir plantilla
      </button>

    </div>
  );
}