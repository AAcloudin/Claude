import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const humanizeText = async (data) => {
  try {
    const response = await api.post('/humanize', data);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.detail || 'Failed to humanize text. Please try again.'
    );
  }
};

export const checkHealth = async () => {
  try {
    const response = await api.get('/health');
    return response.data;
  } catch (error) {
    throw new Error('Failed to connect to server');
  }
};

export default api;
