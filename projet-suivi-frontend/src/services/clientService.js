import api from './api';

const clientService = {
  getAllClients: async () => {
    const response = await api.get('/api/clients');
    return response.data;
  },

  getActiveClients: async () => {
    const response = await api.get('/api/clients/actifs');
    return response.data;
  },

  getClient: async (id) => {
    const response = await api.get(`/api/clients/${id}`);
    return response.data;
  },

  createClient: async (clientData) => {
    const response = await api.post('/api/clients', clientData);
    return response.data;
  },

  updateClient: async (id, clientData) => {
    const response = await api.put(`/api/clients/${id}`, clientData);
    return response.data;
  },

  deleteClient: async (id) => {
    const response = await api.delete(`/api/clients/${id}`);
    return response.data;
  },
};

export default clientService;