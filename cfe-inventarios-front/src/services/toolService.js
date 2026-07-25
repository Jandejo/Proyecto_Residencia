import api from "./api";

const getUsuarioActual = () => {
  const raw = localStorage.getItem("user") || localStorage.getItem("usuario");

  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const getHerramientas = async () => {
  const usuario = getUsuarioActual();
  const params = usuario?.id ? { usuario_id: usuario.id } : {};
  const res = await api.get("/herramientas", { params });
  return res.data;
};

export const createHerramienta = async (data) => {
  const res = await api.post("/herramientas", data);
  return res.data;
};

export const updateHerramienta = async (id, data) => {
  const res = await api.put(`/herramientas/${id}`, data);
  return res.data;
};

export const deleteHerramienta = async (id) => {
  await api.delete(`/herramientas/${id}`);
};
