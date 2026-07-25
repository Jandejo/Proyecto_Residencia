import api from "./api";


// ==============================
// SUBIR PLANTILLA
// ==============================
export const subirPlantilla = async (formData) => {

  const res = await api.post("/reportes/plantilla", formData, {
    headers: {
      "Content-Type": "multipart/form-data"
    }
  });

  return res.data;
};


// ==============================
// GENERAR REPORTE
// ==============================
export const generarReporte = async (data) => {

  console.log(data);

  const res = await api.post("/reportes/generar", data, {
    responseType: "blob"
  });

  const disposition = res.headers["content-disposition"] || "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const nombreArchivo = match?.[1] || `reporte_${data.tipo}.pdf`;

  // descargar archivo
  const url = window.URL.createObjectURL(new Blob([res.data]));

  const a = document.createElement("a");
  a.href = url;
  a.download = nombreArchivo;
  a.click();

  window.URL.revokeObjectURL(url);
};


// ==============================
// LISTAR REPORTES
// ==============================
export const getReportes = async () => {

  const res = await api.get("/reportes");
  return res.data;
};


// ==============================
// DESCARGAR REPORTE
// ==============================
export const descargarReporte = async (nombre) => {

  const res = await api.get(`/reportes/descargar/${nombre}`, {
    responseType: "blob"
  });

  const url = window.URL.createObjectURL(new Blob([res.data]));

  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();

  window.URL.revokeObjectURL(url);
};
