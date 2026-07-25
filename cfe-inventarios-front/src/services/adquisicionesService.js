import api from "./api";

export const getAdquisiciones = async () => {
  const res = await api.get("/adquisiciones");
  return res.data;
};

export const createAdquisicion = async (data) => {
  const res = await api.post("/adquisiciones", data);
  return res.data;
};
