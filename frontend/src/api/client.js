import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const client = axios.create({
  baseURL: API_URL,
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('tasklane_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Normalizes server error messages so components can rely on a single shape.
function extractErrorMessage(error) {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  if (error.message === 'Network Error') {
    return 'Could not reach the server. Check that the API is running.';
  }
  return 'Something went wrong. Please try again.';
}

export const authApi = {
  register: (payload) =>
    client.post('/auth/register', payload).catch((e) => {
      throw new Error(extractErrorMessage(e));
    }),
  login: (payload) =>
    client.post('/auth/login', payload).catch((e) => {
      throw new Error(extractErrorMessage(e));
    }),
  me: () =>
    client.get('/auth/me').catch((e) => {
      throw new Error(extractErrorMessage(e));
    }),
};

export const taskApi = {
  list: () =>
    client.get('/tasks').catch((e) => {
      throw new Error(extractErrorMessage(e));
    }),
  create: (payload) =>
    client.post('/tasks', payload).catch((e) => {
      throw new Error(extractErrorMessage(e));
    }),
  update: (id, payload) =>
    client.put(`/tasks/${id}`, payload).catch((e) => {
      throw new Error(extractErrorMessage(e));
    }),
  remove: (id) =>
    client.delete(`/tasks/${id}`).catch((e) => {
      throw new Error(extractErrorMessage(e));
    }),
};

export default client;
