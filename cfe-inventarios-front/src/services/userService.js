import api from "./api";

export async function getUser(rol) {
  const res = await api.get("/usuarios", {
    params: rol ? { rol } : {}
  });
  return res.data;
}

export async function createUser(usuario) {
  const res = await api.post("/usuarios", usuario);
  return res.data;
}

export async function updateUser(id, usuario) {
  const res = await api.put(`/usuarios/${id}`, usuario);
  return res.data;
}

export async function updateUserPreferences(id, preferencias) {
  const res = await api.patch(`/usuarios/${id}/preferencias`, preferencias);
  return res.data;
}

export async function deleteUser(id) {
  await api.delete(`/usuarios/${id}`);
}
