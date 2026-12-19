import api from './api';

export async function getReadingsRequest(params = {}) {
  const cleanParams = {};
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      cleanParams[key] = value;
    }
  });
  const response = await api.get('/readings', { params: cleanParams });
  return response.data;
}

export async function getReadingByIdRequest(id) {
  const response = await api.get(`/readings/${id}`);
  return response.data;
}

export async function createReadingRequest(payload) {
  const response = await api.post('/readings', payload);
  return response.data;
}

export async function updateReadingRequest(id, payload) {
  const response = await api.put(`/readings/${id}`, payload);
  return response.data;
}

export async function deleteReadingRequest(id) {
  const response = await api.delete(`/readings/${id}`);
  return response.data;
}
