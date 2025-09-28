import api from './api';

const projectService = {
  // Projects
  getAllProjects: async () => {
    const response = await api.get('/api/projets');
    return response.data;
  },

  getProject: async (id) => {
    const response = await api.get(`/api/projets/${id}`);
    return response.data;
  },

  createProject: async (projectData) => {
    const response = await api.post('/api/projets/add', projectData);
    return response.data;
  },

  updateProject: async (id, projectData) => {
    const response = await api.put(`/api/projets/${id}`, projectData);
    return response.data;
  },

  deleteProject: async (id) => {
    const response = await api.delete(`/api/projets/${id}`);
    return response.data;
  },

  // Jalons (Milestones)
  getProjectJalons: async (projectId) => {
    const response = await api.get(`/api/projets/${projectId}/jalons`);
    return response.data;
  },

  updateJalon: async (jalonId, data) => {
    const response = await api.put(`/api/projets/jalons/${jalonId}`, data);
    return response.data;
  },

  validateJalon: async (jalonId, validationData) => {
    const response = await api.post(`/api/projets/jalons/${jalonId}/valider`, validationData);
    return response.data;
  },

  // Nomenclatures
  getProjectNomenclatures: async (projectId) => {
    const response = await api.get(`/api/nomenclatures/projet/${projectId}`);
    return response.data;
  },

  createNomenclature: async (data) => {
    const response = await api.post('/api/nomenclatures', data);
    return response.data;
  },

  updateNomenclature: async (id, data) => {
    const response = await api.put(`/api/nomenclatures/${id}`, data);
    return response.data;
  },

  deleteNomenclature: async (id) => {
    const response = await api.delete(`/api/nomenclatures/${id}`);
    return response.data;
  },

  // Purchase Orders
  getProjectPurchaseOrders: async (projectId) => {
    const response = await api.get(`/api/bons-commande/projet/${projectId}`);
    return response.data;
  },

  createPurchaseOrder: async (data) => {
    const response = await api.post('/api/bons-commande', data);
    return response.data;
  },

  // Documents
  getProjectDocuments: async (projectId) => {
    const response = await api.get(`/api/documents/projet/${projectId}`);
    return response.data;
  },

  uploadDocument: async (formData) => {
    const response = await api.post('/api/documents/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  downloadDocument: async (documentId) => {
    const response = await api.get(`/api/documents/${documentId}/download`, {
      responseType: 'blob',
    });
    return response.data;
  },
};

export default projectService;