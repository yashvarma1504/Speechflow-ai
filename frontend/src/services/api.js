import axios from "axios";

const API = axios.create({
  baseURL: "http://127.0.0.1:8000",
});

export const getTranscriptions = async () => {
  const response = await API.get("/transcriptions/");
  return response.data;
};

export const updateTranscription = async (id, updatedData) => {
  const response = await API.put(
    `/transcriptions/${id}`,
    updatedData
  );

  return response.data;
};

export const deleteTranscription = async (id) => {
  const response = await API.delete(`/transcriptions/${id}`);
  return response.data;
};

export default API;
