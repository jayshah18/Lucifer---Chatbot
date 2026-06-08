import axios from "axios";

const baseURL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const http = axios.create({ baseURL });

export async function startSession() {
  const { data } = await http.post("/sessions");
  return data;
}

export async function sendMessage(sessionId, payload) {
  // payload is { text } for typed answers or { value } for button choices
  const { data } = await http.post(`/sessions/${sessionId}/messages`, payload);
  return data;
}

export async function confirmFlagged(sessionId, value) {
  const { data } = await http.post(`/sessions/${sessionId}/confirm`, { value });
  return data;
}

export async function uploadLogo(sessionId, file) {
  const fd = new FormData();
  fd.append("file", file);
  const { data } = await http.post(`/sessions/${sessionId}/upload-logo`, fd);
  return data;
}

export async function uploadVideo(sessionId, file) {
  const fd = new FormData();
  fd.append("file", file);
  const { data } = await http.post(`/sessions/${sessionId}/upload-video`, fd);
  return data;
}

export async function completeSession(sessionId) {
  const { data } = await http.post(`/sessions/${sessionId}/complete`);
  return data;
}
export async function getHistory() {
  const { data } = await http.get("/history");
  return data;
}

export async function getPastSession(sessionId) {
  const { data } = await http.get(`/history/${sessionId}`);
  return data;
}

export async function deletePastSession(sessionId) {
  const { data } = await http.delete(`/history/${sessionId}`);
  return data;
}

export async function getSessionState(sessionId) {
  const { data } = await http.get(`/sessions/${sessionId}/state`);
  return data;
}
export async function getBrief(sessionId) {
  const { data } = await http.get(`/briefs/${sessionId}`);
  return data;
}

export async function updateBriefFields(sessionId, updates) {
  const { data } = await http.patch(`/briefs/${sessionId}`, updates);
  return data;
}
export async function removeVideo(sessionId, url) {
  const { data } = await http.post(`/briefs/${sessionId}/remove-video`, { url });
  return data;
}

export async function sendBriefWithPdf(sessionId, text, file) {
  const fd = new FormData();
  if (text) fd.append("text", text);
  if (file) fd.append("file", file);
  try {
    const { data } = await http.post(`/sessions/${sessionId}/brief-with-pdf`, fd);
    return data;
  } catch (err) {
    const data = err?.response?.data;
    if (data?.retry) return { message: data.message, retry: true };
    throw err;
  }
}