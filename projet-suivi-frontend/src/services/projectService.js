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

  getJalon: async (jalonId) => {
    const response = await api.get(`/api/projets/jalons/${jalonId}`);
    return response.data;
  },

  updateJalon: async (jalonId, data) => {
    const response = await api.put(`/api/projets/jalons/${jalonId}`, data);
    return response.data;
  },

  // NEW: Enhanced milestone assignment with validation
  assignMilestoneWithValidation: async (jalonId, assignmentData) => {
    const response = await api.post(`/api/projets/jalons/${jalonId}/assign-with-validation`, assignmentData);
    return response.data;
  },

  // NEW: Get project milestones with access control
  getProjectMilestonesWithAccess: async (projectId, userId) => {
    const response = await api.get(`/api/projets/${projectId}/jalons/with-access/${userId}`);
    return response.data;
  },
  
  checkPreviousMilestonesValidated: async (milestoneId) => {
  const response = await api.get(`/api/projets/jalons/${milestoneId}/previous-validated`);
  return response.data;
},

  // NEW: Check if user can access project
  canUserAccessProject: async (projectId, userId) => {
    const response = await api.get(`/api/projets/${projectId}/can-access/${userId}`);
    return response.data;
  },

  // Milestone Assignment Methods
  assignMilestones: async (projectId, assignments) => {
    const response = await api.post(`/api/projets/${projectId}/assign-milestones`, assignments);
    return response.data;
  },

  assignJalon: async (jalonId, assignmentData, userEmail) => {
    const response = await api.post(`/api/projets/jalons/${jalonId}/assign`, assignmentData);
    return response.data;
  },

  // Milestone Validation Methods
  submitMilestoneForValidation: async (jalonId, submissionData) => {
    const response = await api.post(`/api/projets/jalons/${jalonId}/soumettre-validation`, submissionData);
    return response.data;
  },

  validateMilestone: async (jalonId, validationData) => {
    const response = await api.post(`/api/projets/jalons/${jalonId}/valider`, validationData);
    return response.data;
  },

  // NEW: Enhanced validation with sequential check
  validateMilestoneSequential: async (jalonId, validationData) => {
    const response = await api.post(`/api/projets/jalons/${jalonId}/validate-sequential`, validationData);
    return response.data;
  },

  // NEW: Enhanced submission with sequential check
  submitForValidationSequential: async (jalonId, submissionData) => {
    const response = await api.post(`/api/projets/jalons/${jalonId}/submit-sequential`, submissionData);
    return response.data;
  },

  // Milestone Status Management
  updateMilestoneStatus: async (jalonId, status) => {
    const response = await api.put(`/api/projets/jalons/${jalonId}/statut?statut=${status}`);
    return response.data;
  },

  // NEW: Enhanced status update with sequential check
  updateMilestoneStatusWithCheck: async (jalonId, status) => {
    const response = await api.put(`/api/projets/jalons/${jalonId}/statut-with-check?statut=${status}`);
    return response.data;
  },

  // Query Methods
  getMilestonesInValidation: async () => {
    const response = await api.get('/api/projets/jalons/en-validation');
    return response.data;
  },

  getUserAssignedMilestones: async () => {
    const response = await api.get('/api/projets/jalons/mes-jalons');
    return response.data;
  },

  getMilestonesToValidate: async () => {
    const response = await api.get('/api/projets/jalons/a-valider');
    return response.data;
  },

  // NEW: Get accessible milestones for user
  getAccessibleMilestones: async (userId) => {
    const response = await api.get(`/api/projets/jalons/user/${userId}/accessible`);
    return response.data;
  },

  // Project Statistics
  getProjectMilestoneProgress: async (projectId) => {
    const response = await api.get(`/api/projets/${projectId}/milestone-progress`);
    return response.data;
  },

  getMilestoneStatistics: async () => {
    const response = await api.get('/api/projets/milestone-stats');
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

  // Utility Methods
  checkProjectAccess: async (projectId) => {
    const response = await api.get(`/api/projets/${projectId}/can-access`);
    return response.data;
  },
};

export default projectService;