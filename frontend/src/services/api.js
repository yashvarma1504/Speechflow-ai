import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

export const getTranscriptions = async () =>
  (await API.get("/transcriptions/")).data;

export const deleteTranscription = async (id) =>
  (await API.delete(`/transcriptions/${id}`)).data;

export const updateTranscription = async (id, updatedData) =>
  (await API.put(`/transcriptions/${id}`, updatedData)).data;

export default API;