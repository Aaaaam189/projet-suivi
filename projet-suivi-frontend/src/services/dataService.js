import api from './api';

const dataService = {
  // Projects
  async getAllProjects() {
    try {
      const response = await api.get('/api/projets');
      return response.data;
    } catch (error) {
      console.error('Error fetching projects:', error);
      return [];
    }
  },

  async getProject(id) {
    try {
      const response = await api.get(`/api/projets/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching project:', error);
      return null;
    }
  },

  async createProject(projectData) {
    try {
      const response = await api.post('/api/projets/add', projectData);
      return response.data;
    } catch (error) {
      console.error('Error creating project:', error);
      throw error;
    }
  },

  async updateProject(id, projectData) {
    try {
      const response = await api.put(`/api/projets/${id}`, projectData);
      return response.data;
    } catch (error) {
      console.error('Error updating project:', error);
      throw error;
    }
  },

  async deleteProject(id) {
    try {
      await api.delete(`/api/projets/${id}`);
      return true;
    } catch (error) {
      console.error('Error deleting project:', error);
      throw error;
    }
  },

  // Clients
  async getAllClients() {
    try {
      const response = await api.get('/api/clients');
      return response.data;
    } catch (error) {
      console.error('Error fetching clients:', error);
      return [];
    }
  },

  async getActiveClients() {
    try {
      const response = await api.get('/api/clients/actifs');
      return response.data;
    } catch (error) {
      console.error('Error fetching active clients:', error);
      return [];
    }
  },

  async getClient(id) {
    try {
      const response = await api.get(`/api/clients/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching client:', error);
      return null;
    }
  },

  async createClient(clientData) {
    try {
      const response = await api.post('/api/clients', clientData);
      return response.data;
    } catch (error) {
      console.error('Error creating client:', error);
      throw error;
    }
  },

  async updateClient(id, clientData) {
    try {
      const response = await api.put(`/api/clients/${id}`, clientData);
      return response.data;
    } catch (error) {
      console.error('Error updating client:', error);
      throw error;
    }
  },

  async deleteClient(id) {
    try {
      await api.delete(`/api/clients/${id}`);
      return true;
    } catch (error) {
      console.error('Error deleting client:', error);
      throw error;
    }
  },

  // Suppliers (Fournisseurs)
  async getAllSuppliers() {
    try {
      const response = await api.get('/api/fournisseurs');
      return response.data;
    } catch (error) {
      console.error('Error fetching suppliers:', error);
      return [];
    }
  },

  async getActiveSuppliers() {
    try {
      const response = await api.get('/api/fournisseurs/actifs');
      return response.data;
    } catch (error) {
      console.error('Error fetching active suppliers:', error);
      return [];
    }
  },

  async getSupplier(id) {
    try {
      const response = await api.get(`/api/fournisseurs/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching supplier:', error);
      return null;
    }
  },

  async createSupplier(supplierData) {
    try {
      const response = await api.post('/api/fournisseurs', supplierData);
      return response.data;
    } catch (error) {
      console.error('Error creating supplier:', error);
      throw error;
    }
  },

  async updateSupplier(id, supplierData) {
    try {
      const response = await api.put(`/api/fournisseurs/${id}`, supplierData);
      return response.data;
    } catch (error) {
      console.error('Error updating supplier:', error);
      throw error;
    }
  },

  async deleteSupplier(id) {
    try {
      await api.delete(`/api/fournisseurs/${id}`);
      return true;
    } catch (error) {
      console.error('Error deleting supplier:', error);
      throw error;
    }
  },

  // Purchase Orders (Bons de Commande)
  async getAllPurchaseOrders() {
    try {
      const response = await api.get('/api/bons-commande');
      return response.data;
    } catch (error) {
      console.error('Error fetching purchase orders:', error);
      return [];
    }
  },

  async getProjectPurchaseOrders(projectId) {
    try {
      const response = await api.get(`/api/bons-commande/projet/${projectId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching project purchase orders:', error);
      return [];
    }
  },

  async getPurchaseOrder(id) {
    try {
      const response = await api.get(`/api/bons-commande/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching purchase order:', error);
      return null;
    }
  },

  async createPurchaseOrder(orderData) {
    try {
      const response = await api.post('/api/bons-commande', orderData);
      return response.data;
    } catch (error) {
      console.error('Error creating purchase order:', error);
      throw error;
    }
  },

  async updatePurchaseOrder(id, orderData) {
    try {
      const response = await api.put(`/api/bons-commande/${id}`, orderData);
      return response.data;
    } catch (error) {
      console.error('Error updating purchase order:', error);
      throw error;
    }
  },

  async deletePurchaseOrder(id) {
    try {
      await api.delete(`/api/bons-commande/${id}`);
      return true;
    } catch (error) {
      console.error('Error deleting purchase order:', error);
      throw error;
    }
  },

  // Receptions
  async getAllReceptions() {
    try {
      const response = await api.get('/api/receptions');
      return response.data;
    } catch (error) {
      console.error('Error fetching receptions:', error);
      return [];
    }
  },

  async getProjectReceptions(projectId) {
    try {
      const response = await api.get(`/api/receptions/projet/${projectId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching project receptions:', error);
      return [];
    }
  },

  async getReception(id) {
    try {
      const response = await api.get(`/api/receptions/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching reception:', error);
      return null;
    }
  },

  async createReception(receptionData) {
    try {
      const response = await api.post('/api/receptions', receptionData);
      return response.data;
    } catch (error) {
      console.error('Error creating reception:', error);
      throw error;
    }
  },

  async updateReception(id, receptionData) {
    try {
      const response = await api.put(`/api/receptions/${id}`, receptionData);
      return response.data;
    } catch (error) {
      console.error('Error updating reception:', error);
      throw error;
    }
  },

  async deleteReception(id) {
    try {
      await api.delete(`/api/receptions/${id}`);
      return true;
    } catch (error) {
      console.error('Error deleting reception:', error);
      throw error;
    }
  },

  // Documents
  async getAllDocuments() {
    try {
      const response = await api.get('/api/documents');
      return response.data;
    } catch (error) {
      console.error('Error fetching all documents:', error);
      return [];
    }
  },

  async getProjectDocuments(projectId) {
    try {
      const response = await api.get(`/api/documents/projet/${projectId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching documents:', error);
      return [];
    }
  },

  async getDocument(id) {
    try {
      const response = await api.get(`/api/documents/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching document:', error);
      return null;
    }
  },

  async uploadDocument(formData) {
    try {
      const response = await api.post('/api/documents/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Error uploading document:', error);
      throw error;
    }
  },

  async downloadDocument(documentId) {
    try {
      const response = await api.get(`/api/documents/${documentId}/download`, {
        responseType: 'blob',
      });
      return response.data;
    } catch (error) {
      console.error('Error downloading document:', error);
      throw error;
    }
  },

  async deleteDocument(id) {
    try {
      await api.delete(`/api/documents/${id}`);
      return true;
    } catch (error) {
      console.error('Error deleting document:', error);
      throw error;
    }
  },

  // Notifications
  async getUserNotifications() {
    try {
      const response = await api.get('/api/notifications');
      return response.data;
    } catch (error) {
      console.error('Error fetching notifications:', error);
      return [];
    }
  },

  async getUnreadNotifications() {
    try {
      const response = await api.get('/api/notifications/non-lues');
      return response.data;
    } catch (error) {
      console.error('Error fetching unread notifications:', error);
      return [];
    }
  },

  async markNotificationAsRead(id) {
    try {
      await api.put(`/api/notifications/${id}/lire`);
      return true;
    } catch (error) {
      console.error('Error marking notification as read:', error);
      return false;
    }
  },

  async markAllNotificationsAsRead() {
    try {
      await api.put('/api/notifications/lire-toutes');
      return true;
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      return false;
    }
  },

  async deleteNotification(id) {
    try {
      await api.delete(`/api/notifications/${id}`);
      return true;
    } catch (error) {
      console.error('Error deleting notification:', error);
      throw error;
    }
  },

  // Reports
  async getAllReports() {
    try {
      const response = await api.get('/api/rapports');
      return response.data;
    } catch (error) {
      console.error('Error fetching reports:', error);
      return [];
    }
  },

  async getProjectReports(projectId) {
    try {
      const response = await api.get(`/api/rapports/projet/${projectId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching project reports:', error);
      return [];
    }
  },

  async generateReport(reportData) {
    try {
      const response = await api.post('/api/rapports/generer', reportData);
      return response.data;
    } catch (error) {
      console.error('Error generating report:', error);
      throw error;
    }
  },

  async downloadReport(reportId) {
    try {
      const response = await api.get(`/api/rapports/${reportId}/download`, {
        responseType: 'blob',
      });
      return response.data;
    } catch (error) {
      console.error('Error downloading report:', error);
      throw error;
    }
  },

  // Users
  async getCurrentUser() {
    try {
      const response = await api.get('/users/me');
      return response.data;
    } catch (error) {
      console.error('Error fetching current user:', error);
      return null;
    }
  },

  async getAllUsers() {
    try {
      const response = await api.get('/users');
      return response.data;
    } catch (error) {
      console.error('Error fetching users:', error);
      return [];
    }
  },

  async getAllEmployees() {
    try {
      const response = await api.get('/users/employees');
      return response.data;
    } catch (error) {
      console.error('Error fetching employees:', error);
      return [];
    }
  },

  async updateUserProfile(id, profileData) {
    try {
      const response = await api.put(`/users/${id}`, profileData);
      return response.data;
    } catch (error) {
      console.error('Error updating profile:', error);
      throw error;
    }
  },

  async changePassword(id, passwordData) {
    try {
      const response = await api.put(`/users/${id}/changer-mot-de-passe`, passwordData);
      return response.data;
    } catch (error) {
      console.error('Error changing password:', error);
      throw error;
    }
  },

  async uploadProfileImage(userId, formData) {
    try {
      const response = await api.post(`/users/${userId}/profile-image`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Error uploading profile image:', error);
      throw error;
    }
  },

  // Dashboard Stats
  async getProjectWithJalons(projectId) {
    try {
      const response = await api.get(`/api/projets/${projectId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching project details:', error);
      return null;
    }
  },

  // Additional method to get all projects if needed
  async getAllProjectsWithDetails() {
    try {
      const response = await api.get('/api/projets');
      console.log('All projects response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Error fetching all projects:', error);
      return [];
    }
  },

  async getDashboardStats() {
  try {
    const response = await api.get('/api/dashboard/stats');
    
    // Log the raw response
    console.log('=== DASHBOARD API RESPONSE ===');
    console.log('Full response:', response);
    console.log('Response data:', response.data);
    
    const data = response.data;
    
    // Check if we have the expected structure
    console.log('Data check:', {
      hasProjetRecents: !!data.projetRecents,
      projetRecentsLength: data.projetRecents?.length,
      hasJalonsAValider: !!data.jalonsAValider,
      jalonsAValiderLength: data.jalonsAValider?.length,
      totalProjets: data.totalProjets,
      projetsEnCours: data.projetsEnCours,
      projetsTermines: data.projetsTermines,
      projetsEnRetard: data.projetsEnRetard
    });
    
    // If we have projects, log the first one
    if (data.projetRecents && data.projetRecents.length > 0) {
      console.log('First project structure:', data.projetRecents[0]);
      console.log('Project dates:', {
        dateDebutPrevue: data.projetRecents[0].dateDebutPrevue,
        dateFinPrevue: data.projetRecents[0].dateFinPrevue,
        dateCreation: data.projetRecents[0].dateCreation
      });
    }
    
    // Return the data as-is
    return data;
    
  } catch (error) {
    console.error('Dashboard API Error:', error);
    console.error('Error response:', error.response);
    
    // Return empty structure
    return {
      totalProjets: 0,
      projetsEnCours: 0,
      projetsTermines: 0,
      projetsEnRetard: 0,
      projetsParStatut: {},
      projetRecents: [],
      jalonsAValider: [],
      commandesEnAttente: [],
      notificationsRecentes: []
    };
  }
},

// Also add this method to fetch all projects separately if needed:
async getAllProjects() {
  try {
    const response = await api.get('/api/projets');
    console.log('All projects:', response.data);
    return response.data;
  } catch (error) {
    console.error('Error fetching projects:', error);
    return [];
  }
},

  // Search
  async globalSearch(query) {
    try {
      const response = await api.get('/api/search', { params: { q: query } });
      return response.data;
    } catch (error) {
      console.error('Error performing search:', error);
      return {
        projects: [],
        clients: [],
        suppliers: [],
        documents: [],
      };
    }
  },
};

export default dataService;