import api from "./api";

export const getZonas = async () => {
  const res = await api.get("/zonas");
  return res.data;
};