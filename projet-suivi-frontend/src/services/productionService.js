import api from './api';

const productionService = {
  // Get all productions
  getAllProductions: async () => {
    const response = await api.get('/api/productions');
    return response.data;
  },

  // Get productions "en cours"
  getProductionsEnCours: async () => {
    const response = await api.get('/api/productions/en-cours');
    return response.data;
  },

  // Get productions "terminés"
  getProductionsTermines: async () => {
    const response = await api.get('/api/productions/termines');
    return response.data;
  },

  // Get productions with problems
  getProductionsAvecProblemes: async () => {
    const response = await api.get('/api/productions/problemes');
    return response.data;
  },

  // Get overdue productions
  getProductionsEnRetard: async () => {
    const response = await api.get('/api/productions/en-retard');
    return response.data;
  },

  // Get production by project id
  getProductionByProjet: async (projetId) => {
    const response = await api.get(`/api/productions/projet/${projetId}`);
    return response.data;
  },

  // Start a production for a given project with details
  startProduction: async (projetId, data) => {
    const requestData = {
      dateFinPrevue: data.dateFinPrevue || null,
      notes: data.notes || ''
    };
    
    console.log('Sending start production request:', { projetId, requestData });
    
    const response = await api.post(`/api/productions/projet/${projetId}/start`, requestData);
    return response.data;
  },

  // Update production status with full details
  updateProductionStatus: async (projetId, data) => {
    const response = await api.put(`/api/productions/projet/${projetId}/status`, data);
    return response.data;
  },

  // Simple status update for checkbox interface
  updateProductionStatutSimple: async (projetId, statut) => {
    const response = await api.put(`/api/productions/projet/${projetId}/statut-simple?statut=${statut}`);
    return response.data;
  },

  // Mark production as having problems - FIXED: Make sure this method exists
  markAsProblem: async (projetId, description) => {
    console.log('Reporting problem for project:', projetId, 'Description:', description);
    
    try {
      const response = await api.put(`/api/productions/projet/${projetId}/probleme?description=${encodeURIComponent(description)}`);
      return response.data;
    } catch (error) {
      console.error('Error in markAsProblem service:', error);
      throw error;
    }
  }
};

export default productionService;