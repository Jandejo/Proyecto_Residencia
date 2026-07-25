import api from "./api";

export const login = async (email, password) => {
  const res = await api.post("/auth/login", {
    email,
    password
  });

  localStorage.setItem("token", res.data.token);
  localStorage.setItem("rol", res.data.rol);
  localStorage.setItem("usuario", JSON.stringify(res.data));

  return res.data;
};