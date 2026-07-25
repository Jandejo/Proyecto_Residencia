import api from "./api";

export const getTodasAsignaciones = async () => {
  const res = await api.get("/asignaciones");
  return res.data;
};

export const getPrestamos = async (jefeId) => {
  const res = await api.get(`/asignaciones/${jefeId}`);
  return res.data;
};

export const crearPrestamo = async (data) => {
  const res = await api.post("/asignaciones", data);
  return res.data;
};

export const cerrarAsignacion = async (id, data) => {
  const payload = typeof data === "string" ? { nota: data } : data;
  const res = await api.put(`/asignaciones/${id}/cerrar`, payload);
  return res.data;
};
