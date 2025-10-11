import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Button,
  TextField,
  InputAdornment,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Chip,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Stepper,
  Step,
  StepLabel,
  Tooltip,
  Menu,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import {
  Add,
  Search,
  Edit,
  Delete,
  Refresh,
  LocalShipping,
  CheckCircle,
  Warning,
  Inventory,
  CalendarToday,
  Assignment,
  Visibility,
  MoreVert,
  Cancel,
  Receipt,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useSnackbar } from 'notistack';
import { Formik, Form, FieldArray } from 'formik';
import * as Yup from 'yup';
import dataService from '../../services/dataService';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const validationSchema = Yup.object({
  projetId: Yup.number().required('Projet requis'),
  bonCommandeId: Yup.number().required('Bon de commande requis'),
  numeroBonLivraison: Yup.string(),
  commentaires: Yup.string(),
  lignes: Yup.array().of(
    Yup.object({
      ligneBonCommandeId: Yup.number().required('Ligne de commande requise'),
      quantiteRecue: Yup.number().min(0, 'Quantité positive').required('Quantité reçue requise'),
      quantiteConforme: Yup.number().min(0, 'Quantité positive').required('Quantité conforme requise'),
      remarques: Yup.string(),
    })
  ).min(1, 'Au moins une ligne requise'),
});

const statutColors = {
  EN_COURS: 'warning',
  VALIDE: 'success',
  REFUSE: 'error',
};

const statutLabels = {
  EN_COURS: 'En cours',
  VALIDE: 'Validée',
  REFUSE: 'Refusée',
};

const statutLigneColors = {
  CONFORME: 'success',
  NON_CONFORME: 'error',
  PARTIEL: 'warning',
};

const statutLigneLabels = {
  CONFORME: 'Conforme',
  NON_CONFORME: 'Non conforme',
  PARTIEL: 'Partiel',
};

const statusSteps = ['EN_COURS', 'VALIDE'];

function Receptions() {
  const { enqueueSnackbar } = useSnackbar();
  const [receptions, setReceptions] = useState([]);
  const [projects, setProjects] = useState([]);
  const [eligibleProjects, setEligibleProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [openDialog, setOpenDialog] = useState(false);
  const [editingReception, setEditingReception] = useState(null);
  const [viewDetails, setViewDetails] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [receptionToDelete, setReceptionToDelete] = useState(null);
  const [statusMenuAnchor, setStatusMenuAnchor] = useState(null);
  const [selectedReceptionForStatus, setSelectedReceptionForStatus] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [loadingPurchaseOrder, setLoadingPurchaseOrder] = useState(false);

  useEffect(() => {
    loadCurrentUser();
  }, []);

  useEffect(() => {
    if (currentUser) {
      loadData();
    }
  }, [currentUser]);

  const loadCurrentUser = () => {
    try {
      const userData = JSON.parse(localStorage.getItem('user') || '{}');
      console.log('👤 Current user loaded:', userData);
      setCurrentUser(userData);
      return userData;
    } catch (error) {
      console.error('Error loading current user:', error);
      return null;
    }
  };

  const canCreateReception = () => {
    const userRole = currentUser?.role;
    const canCreate = userRole === 'ROLE_LOGISTIQUE' || 
                     userRole === 'ROLE_ADMIN';
    
    console.log('🔐 User can create reception:', canCreate, 'Role:', userRole);
    return canCreate;
  };

  const loadData = async () => {
    setLoading(true);
    try {
      console.log('📥 Loading data for user:', currentUser);
      
      const [receptionsData, projectsData] = await Promise.all([
        dataService.getAllReceptions(),
        dataService.getAllProjects(),
      ]);
      
      setReceptions(Array.isArray(receptionsData) ? receptionsData : []);
      setProjects(Array.isArray(projectsData) ? projectsData : []);

      console.log('📊 Data loaded:', {
        receptions: receptionsData.length,
        projects: projectsData.length
      });

      // Load project milestones to determine eligible projects
      const projectsWithMilestones = await loadProjectsWithMilestones(projectsData);
      setEligibleProjects(projectsWithMilestones);
      
    } catch (error) {
      console.error('Error loading data:', error);
      if (error.response?.status === 403) {
        enqueueSnackbar('Accès refusé lors du chargement des données', { variant: 'error' });
      } else {
        enqueueSnackbar('Erreur lors du chargement des données', { variant: 'error' });
      }
    } finally {
      setLoading(false);
    }
  };

  const loadProjectsWithMilestones = async (projectsData) => {
    const projectsWithMilestones = [];
    const userRole = currentUser?.role;
    const userId = currentUser?.id;
    
    console.log('🔍 Checking project eligibility for user:', { userId, userRole });
    
    for (const project of projectsData) {
      try {
        const milestones = await dataService.getProjectMilestones(project.id);
        const receptionMilestone = milestones.find(m => m.type === 'RECEPTION_ARTICLES');
        
        let isEligible = false;
        let eligibilityReason = '';

        // ADMIN: Can access everything
        if (userRole === 'ROLE_ADMIN') {
          isEligible = true;
          eligibilityReason = 'Administrateur - accès complet';
        }
        // CHEF_PROJET: Can access all projects
        else if (userRole === 'ROLE_CHEF_PROJET') {
          isEligible = true;
          eligibilityReason = 'Chef de projet - accès complet';
        }
        // OTHER USERS: Check if assigned to ANY milestone in this project
        else if (userId) {
          const userAssignedMilestones = milestones.filter(m => m.assignedUserId === userId);
          
          if (userAssignedMilestones.length > 0) {
            isEligible = true;
            eligibilityReason = `Assigné à ${userAssignedMilestones.length} jalon(s) dans ce projet`;
          } else {
            isEligible = false;
            eligibilityReason = 'Non assigné à ce projet';
          }
        } else {
          isEligible = false;
          eligibilityReason = 'Utilisateur non connecté';
        }

        // Additional check: Reception milestone should be EN_COURS for creation
        const canCreateReceptionForProject = receptionMilestone && 
                                           receptionMilestone.statut === 'EN_COURS' && 
                                           receptionMilestone.assignedUserId === userId;

        projectsWithMilestones.push({
          ...project,
          receptionMilestone,
          isEligible,
          eligibilityReason,
          canCreateReception: canCreateReceptionForProject,
          userAssignedMilestones: milestones.filter(m => m.assignedUserId === userId).length
        });
        
      } catch (error) {
        console.error(`Error loading milestones for project ${project.id}:`, error);
        projectsWithMilestones.push({
          ...project,
          isEligible: false,
          eligibilityReason: 'Erreur lors du chargement des jalons',
          canCreateReception: false,
          userAssignedMilestones: 0
        });
      }
    }
    
    const eligibleCount = projectsWithMilestones.filter(p => p.isEligible).length;
    const canCreateCount = projectsWithMilestones.filter(p => p.canCreateReception).length;
    console.log(`🎯 FINAL: ${eligibleCount}/${projectsWithMilestones.length} projects eligible for viewing`);
    console.log(`🛠️ CREATE: ${canCreateCount}/${projectsWithMilestones.length} projects eligible for reception creation`);
    
    return projectsWithMilestones;
  };

  const getEligibleProjectsForCreation = () => {
    return eligibleProjects.filter(project => project.canCreateReception);
  };

  const getEligibleProjectsForViewing = () => {
    return eligibleProjects.filter(project => project.isEligible);
  };

const handleProjectSelect = async (projectId, setFieldValue) => {
    const project = eligibleProjects.find(p => p.id === parseInt(projectId));
    setSelectedProject(project);
    
    if (projectId) {
        setLoadingPurchaseOrder(true);
        try {
            // Use the reception-specific endpoint with fallback
            console.log(`🔄 Loading purchase order for reception creation, project ${projectId}`);
            
            let projectOrders = [];
            
            // Check if the method exists and use it, otherwise fallback to regular method
            if (dataService.getProjectPurchaseOrdersForReception && typeof dataService.getProjectPurchaseOrdersForReception === 'function') {
                console.log('✅ Using reception-specific endpoint');
                projectOrders = await dataService.getProjectPurchaseOrdersForReception(projectId);
            } else {
                console.log('⚠️ Reception method not found, falling back to regular endpoint');
                projectOrders = await dataService.getProjectPurchaseOrders(projectId);
            }
            
            console.log(`✅ Loaded ${projectOrders.length} purchase orders for project ${projectId}:`, projectOrders);
            
            if (projectOrders.length > 0) {
                const firstOrder = projectOrders[0];
                setSelectedOrder(firstOrder);
                
                // Automatically set the bonCommandeId
                setFieldValue('bonCommandeId', firstOrder.id);
                
                // Initialize lines from the purchase order
                if (firstOrder.lignes) {
                    console.log(`📦 Initializing lines from order ${firstOrder.id}:`, firstOrder.lignes);
                    const initialLignes = firstOrder.lignes.map(ligne => ({
                        ligneBonCommandeId: ligne.id,
                        designation: ligne.designation || ligne.nom || 'Article sans nom',
                        reference: ligne.reference || ligne.code || '',
                        quantiteCommandee: ligne.quantite || 0,
                        quantiteRecue: 0,
                        quantiteConforme: 0,
                        remarques: '',
                    }));
                    
                    setFieldValue('lignes', initialLignes);
                }
                
                enqueueSnackbar(`Bon de commande ${firstOrder.numeroBon} sélectionné automatiquement`, { variant: 'success' });
            } else {
                enqueueSnackbar('Aucun bon de commande trouvé pour ce projet', { variant: 'warning' });
                setSelectedOrder(null);
                setFieldValue('bonCommandeId', '');
                setFieldValue('lignes', []);
            }
        } catch (error) {
            console.error('❌ Error loading project purchase order:', error);
            
            // Handle specific error cases
            if (error.response?.status === 403) {
                enqueueSnackbar('Accès refusé pour les commandes de ce projet', { variant: 'error' });
            } else if (error.response?.status === 404) {
                enqueueSnackbar('Aucune commande trouvée pour ce projet', { variant: 'warning' });
            } else if (error.message?.includes('getProjectPurchaseOrdersForReception is not a function')) {
                console.error('Method not found error - using fallback');
                enqueueSnackbar('Problème technique lors du chargement des commandes', { variant: 'error' });
            } else {
                enqueueSnackbar('Erreur lors du chargement de la commande du projet', { variant: 'error' });
            }
            
            setSelectedOrder(null);
            setFieldValue('bonCommandeId', '');
            setFieldValue('lignes', []);
        } finally {
            setLoadingPurchaseOrder(false);
        }
    } else {
        setSelectedOrder(null);
        setFieldValue('bonCommandeId', '');
        setFieldValue('lignes', []);
    }
};

  const handleSubmit = async (values, { setSubmitting, resetForm }) => {
    try {
      const receptionData = {
        bonCommandeId: parseInt(values.bonCommandeId),
        projetId: parseInt(values.projetId),
        numeroBonLivraison: values.numeroBonLivraison || '',
        commentaires: values.commentaires || '',
        lignes: values.lignes.map(ligne => ({
          ligneBonCommandeId: parseInt(ligne.ligneBonCommandeId),
          quantiteRecue: parseInt(ligne.quantiteRecue),
          quantiteConforme: parseInt(ligne.quantiteConforme),
          remarques: ligne.remarques || '',
          statut: calculateLineStatus(ligne.quantiteRecue, ligne.quantiteConforme, ligne.quantiteCommandee),
        })),
      };

      console.log('📤 Submitting reception data:', receptionData);

      if (editingReception) {
        const updatedReception = await dataService.updateReception(editingReception.id, receptionData);
        setReceptions(prev => prev.map(r => 
          r.id === editingReception.id ? updatedReception : r
        ));
        enqueueSnackbar('Réception modifiée avec succès', { variant: 'success' });
      } else {
        const newReception = await dataService.createReception(receptionData);
        setReceptions(prev => [...prev, newReception]);
        enqueueSnackbar('Réception créée avec succès', { variant: 'success' });
      }
      
      handleCloseDialog();
      resetForm();
      loadData();
    } catch (error) {
      console.error('Error saving reception:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Erreur lors de l\'enregistrement';
      enqueueSnackbar(errorMessage, { variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const calculateLineStatus = (quantiteRecue, quantiteConforme, quantiteCommandee) => {
    if (quantiteConforme === quantiteCommandee) {
      return 'CONFORME';
    } else if (quantiteConforme === 0) {
      return 'NON_CONFORME';
    } else {
      return 'PARTIEL';
    }
  };

  const handleDeleteClick = (reception) => {
    setReceptionToDelete(reception);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!receptionToDelete) return;
    
    try {
      await dataService.deleteReception(receptionToDelete.id);
      setReceptions(prev => prev.filter(r => r.id !== receptionToDelete.id));
      enqueueSnackbar('Réception supprimée avec succès', { variant: 'success' });
    } catch (error) {
      console.error('Error deleting reception:', error);
      const errorMessage = error.response?.data?.message || 'Erreur lors de la suppression';
      enqueueSnackbar(errorMessage, { variant: 'error' });
    } finally {
      setDeleteDialogOpen(false);
      setReceptionToDelete(null);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setReceptionToDelete(null);
  };

  const handleStatusMenuOpen = (event, reception) => {
    setStatusMenuAnchor(event.currentTarget);
    setSelectedReceptionForStatus(reception);
  };

  const handleStatusMenuClose = () => {
    setStatusMenuAnchor(null);
    setSelectedReceptionForStatus(null);
  };

  const handleValidateReception = async () => {
    if (!selectedReceptionForStatus) return;

    try {
      const validatedReception = await dataService.validateReception(selectedReceptionForStatus.id);
      setReceptions(prev => prev.map(r => 
        r.id === selectedReceptionForStatus.id ? validatedReception : r
      ));
      enqueueSnackbar('Réception validée avec succès', { variant: 'success' });
    } catch (error) {
      console.error('Error validating reception:', error);
      const errorMessage = error.response?.data?.message || 'Erreur lors de la validation';
      enqueueSnackbar(errorMessage, { variant: 'error' });
    } finally {
      handleStatusMenuClose();
    }
  };

const handleOpenDialog = async (reception = null) => {
  setEditingReception(reception);
  if (reception) {
    try {
      // For editing, load the specific project and its purchase order
      const project = projects.find(p => p.id === reception.projetId);
      setSelectedProject(project);
      
      // FIXED: Use the reception-specific endpoint for editing too
      const projectOrders = await dataService.getProjectPurchaseOrdersForReception(reception.projetId);
      const order = projectOrders.find(o => o.id === reception.bonCommandeId);
      setSelectedOrder(order);
    } catch (error) {
      console.error('Error loading data for editing:', error);
      enqueueSnackbar('Erreur lors du chargement des données', { variant: 'error' });
    }
  } else {
    setSelectedOrder(null);
    setSelectedProject(null);
  }
  setOpenDialog(true);
};

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingReception(null);
    setSelectedOrder(null);
    setSelectedProject(null);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
    }).format(amount || 0);
  };

  const getActiveStep = (statut) => {
    return statusSteps.indexOf(statut);
  };

  const calculateReceptionStats = () => {
    const total = receptions.length;
    const enCours = receptions.filter(r => r.statut === 'EN_COURS').length;
    const validees = receptions.filter(r => r.statut === 'VALIDE').length;
    const refusees = receptions.filter(r => r.statut === 'REFUSE').length;
    
    let totalLignes = 0;
    let conformes = 0;
    let nonConformes = 0;
    let partielles = 0;

    receptions.forEach(reception => {
      reception.lignes?.forEach(ligne => {
        totalLignes++;
        switch(ligne.statut) {
          case 'CONFORME':
            conformes++;
            break;
          case 'NON_CONFORME':
            nonConformes++;
            break;
          case 'PARTIEL':
            partielles++;
            break;
        }
      });
    });

    return {
      total,
      enCours,
      validees,
      refusees,
      conformes,
      nonConformes,
      partielles,
      totalLignes,
      tauxConformite: totalLignes > 0 ? Math.round((conformes / totalLignes) * 100) : 0,
    };
  };

  // Filter receptions to only show those from projects the user can access
  const filteredReceptions = receptions.filter(reception => {
    const userCanViewProject = eligibleProjects.some(project => 
      project.id === reception.projetId && project.isEligible
    );
    
    const matchesSearch = reception.numeroReception?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          reception.numeroBonCommande?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          reception.numeroBonLivraison?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          reception.projetReference?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = selectedStatus === 'all' || reception.statut === selectedStatus;
    
    return userCanViewProject && matchesSearch && matchesStatus;
  });

  const columns = [
    {
      field: 'numeroReception',
      headerName: 'N° Réception',
      width: 140,
    },
    {
      field: 'numeroBonCommande',
      headerName: 'N° Commande',
      width: 140,
    },
    {
      field: 'projetReference',
      headerName: 'Projet',
      width: 150,
      renderCell: (params) => params.row.projetReference || '-',
    },
    {
      field: 'numeroBonLivraison',
      headerName: 'N° BL',
      width: 120,
      renderCell: (params) => params.value || '-',
    },
    {
      field: 'dateReception',
      headerName: 'Date réception',
      width: 140,
      renderCell: (params) => {
        if (!params.value) return '';
        return format(new Date(params.value), 'dd/MM/yyyy HH:mm');
      },
    },
    {
      field: 'receptionneParNom',
      headerName: 'Réceptionné par',
      flex: 1,
      minWidth: 150,
      renderCell: (params) => params.value || '-',
    },
    {
      field: 'statut',
      headerName: 'Statut',
      width: 120,
      renderCell: (params) => (
        <Chip
          label={statutLabels[params.value] || params.value}
          color={statutColors[params.value] || 'default'}
          size="small"
        />
      ),
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 150,
      sortable: false,
      renderCell: (params) => (
        <Box>
          <Tooltip title="Voir détails">
            <IconButton size="small" onClick={() => setViewDetails(params.row)}>
              <Visibility fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Modifier">
            <IconButton 
              size="small" 
              onClick={() => handleOpenDialog(params.row)}
              disabled={params.row.statut === 'VALIDE' || !canCreateReception()}
            >
              <Edit fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Actions statut">
            <IconButton 
              size="small" 
              onClick={(e) => handleStatusMenuOpen(e, params.row)}
              disabled={!canCreateReception()}
            >
              <MoreVert fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Supprimer">
            <IconButton 
              size="small" 
              onClick={() => handleDeleteClick(params.row)}
              color="error"
              disabled={params.row.statut === 'VALIDE' || !canCreateReception()}
            >
              <Delete fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  if (loading) {
    return (
      <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  const stats = calculateReceptionStats();
  const userCanCreate = canCreateReception();
  const eligibleProjectsForCreation = getEligibleProjectsForCreation();
  const eligibleProjectsForViewing = getEligibleProjectsForViewing();

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4" fontWeight="bold">
            Réceptions ({filteredReceptions.length})
          </Typography>
          <Box>
            <Tooltip title="Actualiser">
              <IconButton onClick={loadData} sx={{ mr: 1 }}>
                <Refresh />
              </IconButton>
            </Tooltip>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => handleOpenDialog()}
              disabled={!userCanCreate || eligibleProjectsForCreation.length === 0}
              sx={{
                background: 'linear-gradient(45deg, #1976d2 30%, #42a5f5 90%)',
                boxShadow: '0 3px 5px 2px rgba(33, 150, 243, .3)',
              }}
            >
              Nouvelle réception
            </Button>
          </Box>
        </Box>

        {/* User Role Info */}
        {!userCanCreate && (
          <Alert severity="info" sx={{ mb: 2 }}>
            Vous n'avez pas les droits pour créer des réceptions. Seuls les utilisateurs avec le rôle LOGISTIQUE ou ADMIN peuvent créer des réceptions.
          </Alert>
        )}

        {/* Debug info */}
        <Box sx={{ mb: 2, p: 1, bgcolor: 'grey.100', borderRadius: 1 }}>
          <Typography variant="caption" color="text.secondary">
            Debug: {receptions.length} réceptions | {eligibleProjectsForViewing.length} projets visibles | {eligibleProjectsForCreation.length} projets éligibles pour création | Rôle: {currentUser?.role} | User ID: {currentUser?.id}
          </Typography>
          {eligibleProjectsForCreation.length === 0 && userCanCreate && (
            <Alert severity="warning" sx={{ mt: 1 }}>
              Aucun projet éligible pour créer une réception. Vérifiez que:
              <ul>
                <li>Le jalon "Réception des articles" est EN_COURS</li>
                <li>Vous êtes assigné à ce jalon</li>
                <li>Les jalons précédents sont validés</li>
              </ul>
            </Alert>
          )}
        </Box>

        {/* Filters */}
        <Paper sx={{ p: 2, mb: 3 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                variant="outlined"
                placeholder="Rechercher par numéro de réception, commande, BL ou projet..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search />
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth>
                <InputLabel>Statut</InputLabel>
                <Select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  label="Statut"
                >
                  <MenuItem value="all">Tous les statuts</MenuItem>
                  {Object.entries(statutLabels).map(([key, label]) => (
                    <MenuItem key={key} value={key}>
                      {label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>
        </Paper>

        {/* Stats Cards */}
        <Grid container spacing={2} mb={3}>
          <Grid item xs={12} sm={6} md={2}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography color="text.secondary" gutterBottom variant="body2">
                      Total
                    </Typography>
                    <Typography variant="h6">
                      {stats.total}
                    </Typography>
                  </Box>
                  <Receipt color="primary" />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography color="text.secondary" gutterBottom variant="body2">
                      En cours
                    </Typography>
                    <Typography variant="h6">
                      {stats.enCours}
                    </Typography>
                  </Box>
                  <Inventory color="warning" />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography color="text.secondary" gutterBottom variant="body2">
                      Validées
                    </Typography>
                    <Typography variant="h6">
                      {stats.validees}
                    </Typography>
                  </Box>
                  <CheckCircle color="success" />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography color="text.secondary" gutterBottom variant="body2">
                      Taux conformité
                    </Typography>
                    <Typography variant="h6">
                      {stats.tauxConformite}%
                    </Typography>
                  </Box>
                  <LocalShipping color="info" />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography color="text.secondary" gutterBottom variant="body2">
                      Non conformes
                    </Typography>
                    <Typography variant="h6">
                      {stats.nonConformes}
                    </Typography>
                  </Box>
                  <Warning color="error" />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography color="text.secondary" gutterBottom variant="body2">
                      Projets éligibles
                    </Typography>
                    <Typography variant="h6">
                      {eligibleProjectsForCreation.length}
                    </Typography>
                  </Box>
                  <Assignment color="primary" />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* No Data Alert */}
        {filteredReceptions.length === 0 && (
          <Alert severity="info" sx={{ mb: 3 }}>
            {searchTerm || selectedStatus !== 'all'
              ? 'Aucune réception trouvée avec ces critères.' 
              : eligibleProjectsForViewing.length === 0 
                ? 'Aucun projet accessible. Vous n\'êtes assigné à aucun projet avec des réceptions.'
                : 'Aucune réception enregistrée pour vos projets accessibles.'}
          </Alert>
        )}

        {/* Data Table */}
        {eligibleProjectsForViewing.length > 0 && (
          <Paper sx={{ height: 600, width: '100%' }}>
            <DataGrid
              rows={filteredReceptions}
              columns={columns}
              pageSize={10}
              rowsPerPageOptions={[10, 25, 50]}
              checkboxSelection={false}
              disableSelectionOnClick
            />
          </Paper>
        )}

        {/* Add/Edit Dialog */}
        <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="lg" fullWidth>
          <DialogTitle>
            {editingReception ? 'Modifier la réception' : 'Nouvelle réception'}
          </DialogTitle>
          <Formik
            initialValues={{
              projetId: editingReception?.projetId || '',
              bonCommandeId: editingReception?.bonCommandeId || '',
              numeroBonLivraison: editingReception?.numeroBonLivraison || '',
              commentaires: editingReception?.commentaires || '',
              lignes: editingReception?.lignes || [],
            }}
            validationSchema={validationSchema}
            onSubmit={handleSubmit}
            enableReinitialize
          >
            {({ values, errors, touched, handleChange, handleBlur, isSubmitting, setFieldValue }) => (
              <Form>
                <DialogContent>
                  <Grid container spacing={2}>
                    {/* Project Selection */}
                    <Grid item xs={12} sm={6}>
                      <FormControl fullWidth error={touched.projetId && Boolean(errors.projetId)}>
                        <InputLabel>Projet *</InputLabel>
                        <Select
                          name="projetId"
                          value={values.projetId}
                          onChange={(e) => {
                            handleChange(e);
                            handleProjectSelect(e.target.value, setFieldValue);
                          }}
                          onBlur={handleBlur}
                          label="Projet *"
                          disabled={!!editingReception || loadingPurchaseOrder}
                        >
                          {!editingReception && eligibleProjectsForCreation.length === 0 && (
                            <MenuItem disabled>
                              Aucun projet éligible
                            </MenuItem>
                          )}
                          {!editingReception ? (
                            // For new receptions, only show projects where user can create receptions
                            eligibleProjectsForCreation.map(project => (
                              <MenuItem key={project.id} value={project.id}>
                                <Box>
                                  <Typography variant="body2" fontWeight="bold">
                                    {project.referenceProjet} - {project.nomProjet}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    Client: {project.clientNom} | Jalon réception: {project.receptionMilestone?.statut}
                                  </Typography>
                                  <Typography variant="caption" color="success.main" display="block">
                                    ✓ Assigné à vous | Prêt pour réception
                                  </Typography>
                                </Box>
                              </MenuItem>
                            ))
                          ) : (
                            // For editing, show the current project
                            projects.filter(p => p.id === values.projetId).map(project => (
                              <MenuItem key={project.id} value={project.id}>
                                {project.referenceProjet} - {project.nomProjet}
                              </MenuItem>
                            ))
                          )}
                        </Select>
                        {loadingPurchaseOrder && (
                          <Box sx={{ mt: 1 }}>
                            <Alert severity="info">
                              <Box display="flex" alignItems="center" gap={1}>
                                <CircularProgress size={20} />
                                <Typography>Chargement du bon de commande...</Typography>
                              </Box>
                            </Alert>
                          </Box>
                        )}
                        {!editingReception && eligibleProjectsForCreation.length === 0 && (
                          <Alert severity="warning" sx={{ mt: 1 }}>
                            Aucun projet n'est éligible pour créer une réception. 
                            Vérifiez que:
                            <ul>
                              <li>Les projets ont le jalon "Réception des articles" en cours (EN_COURS)</li>
                              <li>Vous êtes assigné à ce jalon</li>
                              <li>Les jalons précédents sont validés</li>
                            </ul>
                          </Alert>
                        )}
                        {touched.projetId && errors.projetId && (
                          <Typography variant="caption" color="error" sx={{ ml: 2 }}>
                            {errors.projetId}
                          </Typography>
                        )}
                      </FormControl>
                    </Grid>

                    {/* Bon de commande (auto-selected, read-only) */}
                    <Grid item xs={12} sm={6}>
                      <FormControl fullWidth>
                        <InputLabel>Bon de commande</InputLabel>
                        <Select
                          value={values.bonCommandeId || ''}
                          label="Bon de commande"
                          disabled={true}
                        >
                          {selectedOrder ? (
                            <MenuItem value={selectedOrder.id}>
                              <Box>
                                <Typography variant="body2" fontWeight="bold">
                                  {selectedOrder.numeroBon} - {selectedOrder.fournisseurNom}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  Montant: {formatCurrency(selectedOrder.montantTotal)} | Statut: {selectedOrder.statut}
                                </Typography>
                                <Typography variant="caption" color="info.main" display="block">
                                  {selectedOrder.lignes?.length || 0} ligne(s) de commande
                                </Typography>
                              </Box>
                            </MenuItem>
                          ) : (
                            <MenuItem value="">
                              <em>Sélectionnez un projet d'abord</em>
                            </MenuItem>
                          )}
                        </Select>
                        <Typography variant="caption" color="text.secondary" sx={{ mt: 1 }}>
                          Le bon de commande est sélectionné automatiquement
                        </Typography>
                      </FormControl>
                    </Grid>

                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        name="numeroBonLivraison"
                        label="N° Bon de livraison"
                        value={values.numeroBonLivraison}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder="Optionnel"
                      />
                    </Grid>
                    
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        name="commentaires"
                        label="Commentaires"
                        multiline
                        rows={2}
                        value={values.commentaires}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder="Observations générales sur la réception..."
                      />
                    </Grid>
                    
                    {/* Selected Project and Order Info */}
                    {(selectedProject || selectedOrder) && (
                      <Grid item xs={12}>
                        <Paper variant="outlined" sx={{ p: 2, bgcolor: 'grey.50' }}>
                          <Typography variant="subtitle2" gutterBottom>
                            Informations de sélection:
                          </Typography>
                          <Grid container spacing={2}>
                            {selectedProject && (
                              <Grid item xs={12} sm={6}>
                                <Typography variant="caption" color="text.secondary">Projet sélectionné:</Typography>
                                <Typography variant="body2" fontWeight="medium">
                                  {selectedProject.referenceProjet} - {selectedProject.nomProjet}
                                </Typography>
                                <Typography variant="caption" color="text.secondary" display="block">
                                  Client: {selectedProject.clientNom}
                                </Typography>
                                {selectedProject.receptionMilestone && (
                                  <Typography variant="caption" color="info.main" display="block">
                                    Jalon réception: {selectedProject.receptionMilestone.statut} | 
                                    Assigné à: {selectedProject.receptionMilestone.assignedUserName || 'Non assigné'}
                                  </Typography>
                                )}
                              </Grid>
                            )}
                            {selectedOrder && (
                              <Grid item xs={12} sm={6}>
                                <Typography variant="caption" color="text.secondary">Commande sélectionnée:</Typography>
                                <Typography variant="body2" fontWeight="medium">
                                  {selectedOrder.numeroBon} - {selectedOrder.fournisseurNom}
                                </Typography>
                                <Typography variant="caption" color="text.secondary" display="block">
                                  Date: {selectedOrder.dateCommande && format(new Date(selectedOrder.dateCommande), 'dd/MM/yyyy')} | 
                                  Montant: {formatCurrency(selectedOrder.montantTotal)}
                                </Typography>
                                <Typography variant="caption" color="info.main" display="block">
                                  {selectedOrder.lignes?.length || 0} ligne(s) de commande disponible(s)
                                </Typography>
                              </Grid>
                            )}
                          </Grid>
                        </Paper>
                      </Grid>
                    )}
                    
                    {/* Lignes de réception */}
                    {values.lignes.length > 0 && (
                      <Grid item xs={12}>
                        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                          <Typography variant="h6">Lignes de réception *</Typography>
                          <Typography variant="body2" color="text.secondary">
                            {values.lignes.length} ligne(s)
                          </Typography>
                        </Box>
                        
                        <TableContainer component={Paper} variant="outlined">
                          <Table size="small">
                            <TableHead>
                              <TableRow>
                                <TableCell>Désignation</TableCell>
                                <TableCell align="center">Qté commandée</TableCell>
                                <TableCell align="center">Qté reçue *</TableCell>
                                <TableCell align="center">Qté conforme *</TableCell>
                                <TableCell>Statut</TableCell>
                                <TableCell>Remarques</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {values.lignes.map((ligne, index) => {
                                const ligneError = errors.lignes?.[index];
                                const ligneTouched = touched.lignes?.[index];
                                const lineStatus = calculateLineStatus(
                                  ligne.quantiteRecue, 
                                  ligne.quantiteConforme, 
                                  ligne.quantiteCommandee
                                );
                                
                                return (
                                  <TableRow key={index}>
                                    <TableCell>
                                      <Typography variant="body2" fontWeight="medium">
                                        {ligne.designation}
                                      </Typography>
                                      {ligne.reference && (
                                        <Typography variant="caption" color="text.secondary" display="block">
                                          Réf: {ligne.reference}
                                        </Typography>
                                      )}
                                    </TableCell>
                                    <TableCell align="center">
                                      <Typography variant="body2">
                                        {ligne.quantiteCommandee}
                                      </Typography>
                                    </TableCell>
                                    <TableCell align="center">
                                      <TextField
                                        size="small"
                                        type="number"
                                        name={`lignes.${index}.quantiteRecue`}
                                        value={ligne.quantiteRecue}
                                        onChange={(e) => {
                                          handleChange(e);
                                          // Auto-fill quantiteConforme if not set or if they were equal
                                          const newValue = parseInt(e.target.value) || 0;
                                          if (!ligne.quantiteConforme || ligne.quantiteConforme === ligne.quantiteRecue) {
                                            setFieldValue(`lignes.${index}.quantiteConforme`, newValue);
                                          }
                                        }}
                                        onBlur={handleBlur}
                                        error={ligneTouched?.quantiteRecue && Boolean(ligneError?.quantiteRecue)}
                                        helperText={ligneTouched?.quantiteRecue && ligneError?.quantiteRecue}
                                        sx={{ width: 80 }}
                                        inputProps={{ 
                                          min: 0, 
                                          max: ligne.quantiteCommandee * 2 // Allow some over-reception
                                        }}
                                      />
                                    </TableCell>
                                    <TableCell align="center">
                                      <TextField
                                        size="small"
                                        type="number"
                                        name={`lignes.${index}.quantiteConforme`}
                                        value={ligne.quantiteConforme}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        error={ligneTouched?.quantiteConforme && Boolean(ligneError?.quantiteConforme)}
                                        helperText={ligneTouched?.quantiteConforme && ligneError?.quantiteConforme}
                                        sx={{ width: 80 }}
                                        inputProps={{ 
                                          min: 0, 
                                          max: ligne.quantiteRecue 
                                        }}
                                      />
                                    </TableCell>
                                    <TableCell>
                                      <Chip
                                        label={statutLigneLabels[lineStatus]}
                                        color={statutLigneColors[lineStatus]}
                                        size="small"
                                      />
                                    </TableCell>
                                    <TableCell>
                                      <TextField
                                        size="small"
                                        name={`lignes.${index}.remarques`}
                                        value={ligne.remarques}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        placeholder="Observations..."
                                        fullWidth
                                      />
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </TableBody>
                          </Table>
                        </TableContainer>
                        
                        {/* Quality Summary */}
                        {values.lignes.length > 0 && (
                          <Box sx={{ mt: 2, p: 1, bgcolor: 'grey.50', borderRadius: 1 }}>
                            <Typography variant="subtitle2" gutterBottom>
                              Résumé qualité:
                            </Typography>
                            <Grid container spacing={1}>
                              {(() => {
                                const summary = values.lignes.reduce((acc, ligne) => {
                                  const status = calculateLineStatus(
                                    ligne.quantiteRecue, 
                                    ligne.quantiteConforme, 
                                    ligne.quantiteCommandee
                                  );
                                  acc[status] = (acc[status] || 0) + 1;
                                  return acc;
                                }, {});
                                
                                return Object.entries(summary).map(([status, count]) => (
                                  <Grid item key={status}>
                                    <Chip
                                      label={`${count} ${statutLigneLabels[status]?.toLowerCase()}`}
                                      color={statutLigneColors[status]}
                                      size="small"
                                      variant="outlined"
                                    />
                                  </Grid>
                                ));
                              })()}
                            </Grid>
                          </Box>
                        )}
                      </Grid>
                    )}
                    
                    {values.projetId && values.lignes.length === 0 && !loadingPurchaseOrder && (
                      <Grid item xs={12}>
                        <Alert severity="warning">
                          Aucune ligne de commande disponible pour ce projet.
                          {selectedOrder && selectedOrder.lignes && (
                            <Typography variant="body2" sx={{ mt: 1 }}>
                              Le bon de commande a {selectedOrder.lignes.length} ligne(s) mais elles n'ont pas pu être chargées.
                            </Typography>
                          )}
                        </Alert>
                      </Grid>
                    )}
                  </Grid>
                </DialogContent>
                <DialogActions>
                  <Button onClick={handleCloseDialog}>Annuler</Button>
                  <Button 
                    type="submit" 
                    variant="contained" 
                    disabled={isSubmitting || values.lignes.length === 0 || !userCanCreate || !values.bonCommandeId}
                  >
                    {isSubmitting ? 'Enregistrement...' : (editingReception ? 'Modifier' : 'Créer')}
                  </Button>
                </DialogActions>
              </Form>
            )}
          </Formik>
        </Dialog>

        {/* View Details Dialog */}
        <Dialog open={!!viewDetails} onClose={() => setViewDetails(null)} maxWidth="lg" fullWidth>
          <DialogTitle>
            Détails de la réception {viewDetails?.numeroReception}
          </DialogTitle>
          <DialogContent>
            {viewDetails && (
              <Grid container spacing={3}>
                <Grid item xs={12}>
                  <Stepper activeStep={getActiveStep(viewDetails.statut)} alternativeLabel>
                    {statusSteps.map((step) => (
                      <Step key={step}>
                        <StepLabel>{statutLabels[step]}</StepLabel>
                      </Step>
                    ))}
                  </Stepper>
                </Grid>
                
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">N° Bon de commande</Typography>
                  <Typography variant="body1" fontWeight="medium">
                    {viewDetails.numeroBonCommande}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">N° Bon de livraison</Typography>
                  <Typography variant="body1">
                    {viewDetails.numeroBonLivraison || '-'}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">Projet</Typography>
                  <Typography variant="body1">
                    {viewDetails.projetReference || '-'}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">Date de réception</Typography>
                  <Typography>
                    {viewDetails.dateReception && format(new Date(viewDetails.dateReception), 'dd MMMM yyyy à HH:mm', { locale: fr })}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">Réceptionné par</Typography>
                  <Typography>{viewDetails.receptionneParNom || '-'}</Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">Statut</Typography>
                  <Chip
                    label={statutLabels[viewDetails.statut] || viewDetails.statut}
                    color={statutColors[viewDetails.statut] || 'default'}
                  />
                </Grid>
                {viewDetails.commentaires && (
                  <Grid item xs={12}>
                    <Typography variant="subtitle2" color="text.secondary">Commentaires</Typography>
                    <Typography sx={{ whiteSpace: 'pre-wrap' }}>{viewDetails.commentaires}</Typography>
                  </Grid>
                )}
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                    Lignes de réception
                  </Typography>
                  {viewDetails.lignes && viewDetails.lignes.length > 0 ? (
                    <TableContainer component={Paper} variant="outlined">
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Désignation</TableCell>
                            <TableCell align="center">Qté reçue</TableCell>
                            <TableCell align="center">Qté conforme</TableCell>
                            <TableCell align="center">Statut</TableCell>
                            <TableCell>Remarques</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {viewDetails.lignes.map((ligne, index) => (
                            <TableRow key={index}>
                              <TableCell>
                                <Typography variant="body2">
                                  Ligne {index + 1}
                                </Typography>
                              </TableCell>
                              <TableCell align="center">{ligne.quantiteRecue}</TableCell>
                              <TableCell align="center">{ligne.quantiteConforme}</TableCell>
                              <TableCell align="center">
                                <Chip
                                  label={statutLigneLabels[ligne.statut]}
                                  color={statutLigneColors[ligne.statut]}
                                  size="small"
                                />
                              </TableCell>
                              <TableCell>{ligne.remarques || '-'}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  ) : (
                    <Typography color="text.secondary">Aucune ligne de réception</Typography>
                  )}
                </Grid>
              </Grid>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setViewDetails(null)}>Fermer</Button>
          </DialogActions>
        </Dialog>

        {/* Status Menu */}
        <Menu
          anchorEl={statusMenuAnchor}
          open={Boolean(statusMenuAnchor)}
          onClose={handleStatusMenuClose}
        >
          {selectedReceptionForStatus && selectedReceptionForStatus.statut === 'EN_COURS' && (
            <MenuItem onClick={handleValidateReception}>
              <Box display="flex" alignItems="center" gap={1}>
                <CheckCircle color="success" />
                <span>Valider la réception</span>
              </Box>
            </MenuItem>
          )}
          {selectedReceptionForStatus && selectedReceptionForStatus.statut === 'VALIDE' && (
            <MenuItem disabled>
              <Box display="flex" alignItems="center" gap={1}>
                <CheckCircle color="success" />
                <span>Réception déjà validée</span>
              </Box>
            </MenuItem>
          )}
        </Menu>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onClose={handleDeleteCancel}>
          <DialogTitle>Confirmer la suppression</DialogTitle>
          <DialogContent>
            <Typography>
              Êtes-vous sûr de vouloir supprimer la réception{' '}
              <strong>{receptionToDelete?.numeroReception}</strong> ?
            </Typography>
            <Alert severity="warning" sx={{ mt: 2 }}>
              {receptionToDelete?.statut === 'VALIDE' 
                ? 'Impossible de supprimer une réception validée.'
                : 'Cette action est irréversible. Les quantités reçues seront déduites des lignes de commande.'}
            </Alert>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleDeleteCancel}>Annuler</Button>
            <Button 
              onClick={handleDeleteConfirm} 
              color="error" 
              variant="contained"
              disabled={receptionToDelete?.statut === 'VALIDE'}
              startIcon={<Delete />}
            >
              Supprimer
            </Button>
          </DialogActions>
        </Dialog>
      </motion.div>
    </Container>
  );
}

export default Receptions;