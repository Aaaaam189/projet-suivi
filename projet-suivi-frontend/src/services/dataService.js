import api from './api';

const dataService = {
  // Projects - Fixed endpoints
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
  
  async getProjectMilestones(projectId) {
    try {
      const response = await api.get(`/api/projets/${projectId}/jalons`);
      return response.data;
    } catch (error) {
      console.error('Error fetching project milestones:', error);
      return [];
    }
  },

  // NEW: Enhanced milestone endpoints
  async canUserValidateMilestone(jalonId, userId) {
    try {
      const response = await api.get(`/api/projets/jalons/${jalonId}/can-validate/${userId}`);
      return response.data;
    } catch (error) {
      console.error('Error checking validation permission:', error);
      return false;
    }
  },

  async checkPreviousMilestonesValidated(jalonId) {
    try {
      const response = await api.get(`/api/projets/jalons/${jalonId}/previous-validated`);
      return response.data;
    } catch (error) {
      console.error('Error checking previous milestones:', error);
      return false;
    }
  },

  async canStartMilestone(jalonId, userId) {
    try {
      const response = await api.get(`/api/projets/jalons/${jalonId}/can-start`);
      return response.data;
    } catch (error) {
      console.error('Error checking if milestone can start:', error);
      return false;
    }
  },

  async getUserAccessibleMilestones(userId) {
    try {
      const response = await api.get(`/api/projets/jalons/user/${userId}/accessible`);
      return response.data;
    } catch (error) {
      console.error('Error fetching accessible milestones:', error);
      return [];
    }
  },

  async validateMilestoneWithSequentialCheck(jalonId, validationData) {
    try {
      const response = await api.post(`/api/projets/jalons/${jalonId}/validate-sequential`, validationData);
      return response.data;
    } catch (error) {
      console.error('Error validating milestone with sequential check:', error);
      throw error;
    }
  },

  async submitForValidationWithCheck(jalonId, submissionData) {
    try {
      const response = await api.post(`/api/projets/jalons/${jalonId}/submit-sequential`, submissionData);
      return response.data;
    } catch (error) {
      console.error('Error submitting milestone with sequential check:', error);
      throw error;
    }
  },

  async updateMilestoneStatusWithCheck(jalonId, statut) {
    try {
      const response = await api.put(`/api/projets/jalons/${jalonId}/statut-with-check?statut=${statut}`);
      return response.data;
    } catch (error) {
      console.error('Error updating milestone status with check:', error);
      throw error;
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
      const response = await api.delete(`/api/projets/${id}`);
      console.log('Delete response:', response); // Debug log
      return true;
    } catch (error) {
      console.error('Delete project error details:', error);
      console.error('Error response:', error.response);
      throw error;
    }
  },

  // Clients - Fixed endpoints
  async getAllClients() {
    try {
      const response = await api.get('/api/clients');
      return response.data;
    } catch (error) {
      console.error('Error fetching clients:', error);
      return [];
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

  // Nomenclatures
  async createNomenclature(nomenclatureData) {
    try {
      const response = await api.post('/api/nomenclatures', nomenclatureData);
      return response.data;
    } catch (error) {
      console.error('Error creating nomenclature:', error);
      throw error;
    }
  },

  async updateNomenclature(id, nomenclatureData) {
    try {
      const response = await api.put(`/api/nomenclatures/${id}`, nomenclatureData);
      return response.data;
    } catch (error) {
      console.error('Error updating nomenclature:', error);
      throw error;
    }
  },

  async deleteNomenclature(id) {
    try {
      await api.delete(`/api/nomenclatures/${id}`);
      return true;
    } catch (error) {
      console.error('Error deleting nomenclature:', error);
      throw error;
    }
  },

  async getNonOrderedNomenclatures(projectId) {
    try {
      const response = await api.get(`/api/nomenclatures/projet/${projectId}/non-commandees`);
      return response.data;
    } catch (error) {
      console.error('Error fetching non-ordered nomenclatures:', error);
      return [];
    }
  },

  async uploadNomenclatureExcel(projectId, formData) {
    try {
      const response = await api.post(`/api/nomenclatures/import-excel/${projectId}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Error uploading nomenclature Excel:', error);
      throw error;
    }
  },

  async getProjectNomenclatures(projectId) {
    try {
      const response = await api.get(`/api/nomenclatures/projet/${projectId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching project nomenclatures:', error);
      return [];
    }
  },

  async getAllNomenclatures() {
    try {
      const response = await api.get('/api/nomenclatures');
      return response.data;
    } catch (error) {
      console.error('Error fetching all nomenclatures:', error);
      return [];
    }
  },

  async getNomenclature(id) {
    try {
      const response = await api.get(`/api/nomenclatures/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching nomenclature:', error);
      return null;
    }
  },

  // Suppliers (Fournisseurs) - Fixed endpoints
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

  // Purchase Orders (Bons de Commande) - Fixed endpoints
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

  // FIXED: Proper async method for reception-specific purchase orders
  async getProjectPurchaseOrdersForReception(projectId) {
    try {
      console.log(`🔄 Fetching purchase orders for reception, project: ${projectId}`);
      const response = await api.get(`/api/bons-commande/projet/${projectId}/reception`);
      console.log(`✅ Received ${response.data?.length || 0} purchase orders for reception`);
      return response.data;
    } catch (error) {
      console.error('❌ Error fetching project purchase orders for reception:', error);
      if (error.response?.status === 403) {
        console.error('Access denied for reception purchase orders');
      }
      return [];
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

  async updatePurchaseOrderStatus(id, status) {
    try {
      const response = await api.put(`/api/bons-commande/${id}/statut?statut=${status}`);
      return response.data;
    } catch (error) {
      console.error('Error updating purchase order status:', error);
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

  async uploadPurchaseOrderPdf(id, formData) {
    try {
      const response = await api.post(`/api/bons-commande/${id}/upload-pdf`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Error uploading purchase order PDF:', error);
      throw error;
    }
  },

  async downloadPurchaseOrderPdf(id) {
    try {
      const response = await api.get(`/api/bons-commande/${id}/download-pdf`, {
        responseType: 'blob',
      });
      return response.data;
    } catch (error) {
      console.error('Error downloading purchase order PDF:', error);
      throw error;
    }
  },

  // Receptions - Fixed endpoints (UPDATED with projectId)
  async getAllReceptions() {
    try {
      const response = await api.get('/api/receptions');
      return response.data;
    } catch (error) {
      console.error('Error fetching receptions:', error);
      return [];
    }
  },

  async getReceptionsByPurchaseOrder(bonCommandeId) {
    try {
      const response = await api.get(`/api/receptions/bon-commande/${bonCommandeId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching receptions by purchase order:', error);
      return [];
    }
  },

  async getReceptionsByProject(projetId) {
    try {
      const response = await api.get(`/api/receptions/projet/${projetId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching receptions by project:', error);
      return [];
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

  async validateReception(id) {
    try {
      const response = await api.put(`/api/receptions/${id}/valider`);
      return response.data;
    } catch (error) {
      console.error('Error validating reception:', error);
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

  // Documents - Fixed endpoints and file upload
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

  // Production - Fixed API paths
  production: {
    getAllProductions: async () => {
      try {
        const response = await api.get('/api/productions');
        return response.data || [];
      } catch (error) {
        console.error('Error fetching productions:', error);
        return [];
      }
    },

    getProductionsEnCours: async () => {
      try {
        const response = await api.get('/api/productions/en-cours');
        return response.data || [];
      } catch (error) {
        if (error.response?.status === 404) {
          return [];
        }
        console.error('Error fetching productions en cours:', error);
        return [];
      }
    },

    getProductionsAValider: async () => {
      try {
        const response = await api.get('/api/productions/a-valider');
        return response.data || [];
      } catch (error) {
        if (error.response?.status === 404) {
          return [];
        }
        console.error('Error fetching productions à valider:', error);
        return [];
      }
    },

    getProductionByProject: async (projectId) => {
      try {
        const response = await api.get(`/api/productions/projet/${projectId}`);
        return response.data;
      } catch (error) {
        console.error('Error fetching production by project:', error);
        return null;
      }
    },

    updateProductionStatus: async (projectId, data) => {
      try {
        const response = await api.put(`/api/productions/projet/${projectId}/status`, data);
        return response.data;
      } catch (error) {
        console.error('Error updating production:', error);
        throw error;
      }
    },

    startProduction: async (projectId, data) => {
      try {
        const response = await api.post(`/api/productions/projet/${projectId}/start`, data);
        return response.data;
      } catch (error) {
        console.error('Error starting production:', error);
        throw error;
      }
    },

    updateProductionStatutSimple: async (projectId, statut) => {
      try {
        const response = await api.put(`/api/productions/projet/${projectId}/statut-simple?statut=${statut}`);
        return response.data;
      } catch (error) {
        console.error('Error updating production status simple:', error);
        throw error;
      }
    },

    // FIXED: This method was missing from the production object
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
  },

  // Expeditions - Fixed API paths
  expedition: {
    getAllExpeditions: async () => {
      try {
        const response = await api.get('/api/expeditions');
        return response.data || [];
      } catch (error) {
        console.error('Error fetching expeditions:', error);
        return [];
      }
    },

    getExpeditionsByProject: async (projectId) => {
      try {
        const response = await api.get(`/api/expeditions/projet/${projectId}`);
        return response.data;
      } catch (error) {
        console.error('Error fetching expeditions by project:', error);
        return [];
      }
    },

    getExpeditionsEnRetard: async () => {
      try {
        const response = await api.get('/api/expeditions/en-retard');
        return response.data || [];
      } catch (error) {
        if (error.response?.status === 404) {
          return [];
        }
        console.error('Error fetching expeditions en retard:', error);
        return [];
      }
    },

    createExpedition: async (data) => {
      try {
        const response = await api.post('/api/expeditions', data);
        return response.data;
      } catch (error) {
        console.error('Error creating expedition:', error);
        throw error;
      }
    },

    updateExpeditionStatus: async (id, status) => {
      try {
        const response = await api.put(`/api/expeditions/${id}/statut?statut=${status}`);
        return response.data;
      } catch (error) {
        console.error('Error updating expedition status:', error);
        throw error;
      }
    },

    uploadExpeditionDocuments: async (expeditionId, files) => {
      const formData = new FormData();
      files.forEach(file => {
        formData.append('files', file);
      });
      
      try {
        const response = await api.post(`/api/expeditions/${expeditionId}/documents`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
        return response.data;
      } catch (error) {
        console.error('Error uploading expedition documents:', error);
        throw error;
      }
    }
  },

  // Notifications - Fixed endpoints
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

  // Dashboard Stats - Fixed endpoint
  async getDashboardStats() {
    try {
      const response = await api.get('/api/dashboard/stats');
      return response.data;
    } catch (error) {
      console.error('Dashboard API Error:', error);
      return {
        totalProjets: 0,
        projetsEnCours: 0,
        projetsTermines: 0,
        projetsEnRetard: 0,
        projetRecents: [],
        jalonsAValider: [],
      };
    }
  },

  // Users - Fixed endpoints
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
      const response = await api.get('/users/');
      return response.data;
    } catch (error) {
      console.error('Error fetching users:', error);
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
  }
};

export default dataService;