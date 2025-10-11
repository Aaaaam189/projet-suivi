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
  List,
  ListItem,
  ListItemText,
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
  FileUpload,
  UploadFile,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useSnackbar } from 'notistack';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import dataService from '../../services/dataService';

const statusSteps = ['EN_PREPARATION', 'PRETE', 'EXPEDIEE', 'EN_TRANSIT', 'LIVREE'];

const statusConfig = {
  'EN_PREPARATION': { color: 'warning', label: 'En préparation' },
  'PRETE': { color: 'info', label: 'Prête à expédier' },
  'EXPEDIEE': { color: 'primary', label: 'Expédiée' },
  'EN_TRANSIT': { color: 'secondary', label: 'En transit' },
  'LIVREE': { color: 'success', label: 'Livrée' },
  'ANNULEE': { color: 'error', label: 'Annulée' },
  'PROBLEME_LIVRAISON': { color: 'error', label: 'Problème livraison' },
};

const documentTypeConfig = {
  'BON_LIVRAISON': { color: 'primary', label: 'Bon de livraison' },
  'FACTURE': { color: 'secondary', label: 'Facture' },
  'CERTIFICAT_CONFORMITE': { color: 'success', label: 'Certificat de conformité' },
  'BORDEREAU_TRANSPORT': { color: 'info', label: 'Bordereau de transport' },
  'PHOTO_COLIS': { color: 'warning', label: 'Photo du colis' },
  'AUTRE': { color: 'default', label: 'Autre document' },
};

function Expeditions() {
  const { enqueueSnackbar } = useSnackbar();
  const [expeditions, setExpeditions] = useState([]);
  const [projects, setProjects] = useState([]);
  const [eligibleProjects, setEligibleProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [openDialog, setOpenDialog] = useState(false);
  const [editingExpedition, setEditingExpedition] = useState(null);
  const [viewDetails, setViewDetails] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [expeditionToDelete, setExpeditionToDelete] = useState(null);
  const [statusMenuAnchor, setStatusMenuAnchor] = useState(null);
  const [selectedExpeditionForStatus, setSelectedExpeditionForStatus] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [loadingPurchaseOrder, setLoadingPurchaseOrder] = useState(false);
  const [openDocumentDialog, setOpenDocumentDialog] = useState(false);
  const [selectedExpeditionForDocuments, setSelectedExpeditionForDocuments] = useState(null);
  const [files, setFiles] = useState([]);
  const [bonsCommande, setBonsCommande] = useState([]);

  const [formData, setFormData] = useState({
    projetId: '',
    bonCommandeId: '',
    dateExpedition: dayjs(),
    transporteur: '',
    numeroSuivi: '',
    dateLivraisonPrevue: null,
    destinataire: '',
    adresseLivraison: '',
    notes: '',
    lignes: []
  });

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
      setCurrentUser(userData);
      return userData;
    } catch (error) {
      console.error('Error loading current user:', error);
      return null;
    }
  };

  const canCreateExpedition = () => {
    const userRole = currentUser?.role;
    const canCreate = userRole === 'ROLE_LOGISTIQUE' || 
                     userRole === 'ROLE_ADMIN';
    return canCreate;
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [expeditionsData, projectsData] = await Promise.all([
        dataService.expedition.getAllExpeditions(),
        dataService.getAllProjects(),
      ]);
      
      setExpeditions(Array.isArray(expeditionsData) ? expeditionsData : []);
      setProjects(Array.isArray(projectsData) ? projectsData : []);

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
    
    for (const project of projectsData) {
      try {
        const milestones = await dataService.getProjectMilestones(project.id);
        const expeditionMilestone = milestones.find(m => m.type === 'EXPEDITION');
        
        let isEligible = false;
        let eligibilityReason = '';

        // ADMIN: Can access everything
        if (userRole === 'ROLE_ADMIN') {
          isEligible = true;
        }
        // CHEF_PROJET: Can access all projects
        else if (userRole === 'ROLE_CHEF_PROJET') {
          isEligible = true;
        }
        // LOGISTIQUE: Can access projects where they are assigned to expedition milestone
        else if (userRole === 'ROLE_LOGISTIQUE' && userId) {
          const userAssignedMilestones = milestones.filter(m => m.assignedUserId === userId);
          isEligible = userAssignedMilestones.length > 0;
        }

        // Additional check: Expedition milestone should be EN_COURS for creation
        const canCreateExpeditionForProject = expeditionMilestone && 
                                           expeditionMilestone.statut === 'EN_COURS' && 
                                           expeditionMilestone.assignedUserId === userId;

        projectsWithMilestones.push({
          ...project,
          expeditionMilestone,
          isEligible,
          canCreateExpedition: canCreateExpeditionForProject,
        });
        
      } catch (error) {
        console.error(`Error loading milestones for project ${project.id}:`, error);
        projectsWithMilestones.push({
          ...project,
          isEligible: false,
          canCreateExpedition: false,
        });
      }
    }
    
    return projectsWithMilestones;
  };

  const getEligibleProjectsForCreation = () => {
    return eligibleProjects.filter(project => project.canCreateExpedition);
  };

  const getEligibleProjectsForViewing = () => {
    return eligibleProjects.filter(project => project.isEligible);
  };

  const loadBonsCommandeByProject = async (projectId) => {
    setLoadingPurchaseOrder(true);
    try {
      let projectOrders = [];
      
      // Use the expedition-specific endpoint with fallback
      if (dataService.getProjectPurchaseOrdersForExpedition && typeof dataService.getProjectPurchaseOrdersForExpedition === 'function') {
        projectOrders = await dataService.getProjectPurchaseOrdersForExpedition(projectId);
      } else {
        projectOrders = await dataService.getProjectPurchaseOrders(projectId);
      }
      
      setBonsCommande(projectOrders || []);
    } catch (error) {
      console.error('Error loading purchase orders:', error);
      
      // Handle specific error cases
      if (error.response?.status === 403) {
        enqueueSnackbar('Accès refusé pour les commandes de ce projet', { variant: 'error' });
      } else if (error.response?.status === 404) {
        enqueueSnackbar('Aucune commande trouvée pour ce projet', { variant: 'warning' });
      } else {
        enqueueSnackbar('Erreur lors du chargement des commandes du projet', { variant: 'error' });
      }
      
      setBonsCommande([]);
    } finally {
      setLoadingPurchaseOrder(false);
    }
  };

  // Function to load purchase order lines and auto-populate articles
  const loadLignesCommande = async (bonCommandeId) => {
    if (!bonCommandeId) {
      setFormData(prev => ({ ...prev, lignes: [] }));
      return;
    }
    
    try {
      const selectedBonCommande = bonsCommande.find(bc => bc.id === parseInt(bonCommandeId));
      
      if (selectedBonCommande && selectedBonCommande.lignes && selectedBonCommande.lignes.length > 0) {
        // Auto-populate expedition lines from purchase order lines
        const autoLignes = selectedBonCommande.lignes.map(ligne => ({
          ligneCommandeId: ligne.id,
          reference: ligne.reference,
          designation: ligne.designation,
          quantiteExpediee: Math.max(1, ligne.quantite - (ligne.quantiteRecue || 0)), // Remaining quantity, min 1
          numeroSerie: '',
          numeroLot: ''
        }));
        
        setFormData(prev => ({ ...prev, lignes: autoLignes }));
        enqueueSnackbar(`${autoLignes.length} articles chargés automatiquement`, { variant: 'success' });
      } else {
        setFormData(prev => ({ ...prev, lignes: [] }));
        enqueueSnackbar('Aucun article trouvé dans ce bon de commande', { variant: 'warning' });
      }
    } catch (error) {
      console.error('Error loading purchase order lines:', error);
      enqueueSnackbar('Erreur lors du chargement des articles', { variant: 'error' });
      setFormData(prev => ({ ...prev, lignes: [] }));
    }
  };

  const handleProjectSelect = async (projectId) => {
    const project = eligibleProjects.find(p => p.id === parseInt(projectId));
    setSelectedProject(project);
    
    if (projectId) {
      // Auto-set destinataire to client name
      const destinataire = project?.clientNom || '';
      
      setFormData(prev => ({ 
        ...prev, 
        projetId: projectId, 
        bonCommandeId: '', 
        destinataire: destinataire,
        lignes: [] 
      }));
      
      try {
        // Load purchase orders only
        await loadBonsCommandeByProject(projectId);
        
        if (bonsCommande.length > 0) {
          const firstOrder = bonsCommande[0];
          setSelectedOrder(firstOrder);
          setFormData(prev => ({ ...prev, bonCommandeId: firstOrder.id }));
          // Auto-load articles from the first purchase order
          await loadLignesCommande(firstOrder.id);
        } else {
          setSelectedOrder(null);
          setFormData(prev => ({ ...prev, bonCommandeId: '' }));
        }
      } catch (error) {
        console.error('Error loading project data:', error);
        enqueueSnackbar('Erreur lors du chargement des données du projet', { variant: 'error' });
        setSelectedOrder(null);
        setFormData(prev => ({ ...prev, bonCommandeId: '' }));
      }
    } else {
      setSelectedOrder(null);
      setFormData(prev => ({ ...prev, bonCommandeId: '', destinataire: '', lignes: [] }));
      setBonsCommande([]);
    }
  };

  const addLigne = () => {
    setFormData({
      ...formData,
      lignes: [
        ...formData.lignes,
        {
          ligneCommandeId: null,
          reference: '',
          designation: '',
          quantiteExpediee: 1,
          numeroSerie: '',
          numeroLot: ''
        }
      ]
    });
  };

  const updateLigne = (index, field, value) => {
    const updatedLignes = [...formData.lignes];
    updatedLignes[index][field] = value;
    setFormData({ ...formData, lignes: updatedLignes });
  };

  const removeLigne = (index) => {
    const updatedLignes = formData.lignes.filter((_, i) => i !== index);
    setFormData({ ...formData, lignes: updatedLignes });
  };

  const createExpedition = async () => {
    try {
      if (!formData.projetId) {
        enqueueSnackbar('Veuillez sélectionner un projet', { variant: 'error' });
        return;
      }
      if (!formData.transporteur) {
        enqueueSnackbar('Veuillez indiquer le transporteur', { variant: 'error' });
        return;
      }
      if (formData.lignes.length === 0) {
        enqueueSnackbar('Veuillez ajouter au moins un article à expédier', { variant: 'error' });
        return;
      }

      const expeditionData = {
        ...formData,
        dateExpedition: formData.dateExpedition.format('YYYY-MM-DDTHH:mm:ss'),
        dateLivraisonPrevue: formData.dateLivraisonPrevue 
          ? formData.dateLivraisonPrevue.format('YYYY-MM-DDTHH:mm:ss') 
          : null
      };

      await dataService.expedition.createExpedition(expeditionData);
      setOpenDialog(false);
      resetForm();
      loadData();
      enqueueSnackbar('Expédition créée avec succès', { variant: 'success' });
    } catch (error) {
      console.error('Error creating expedition:', error);
      const errorMessage = error.response?.data?.message || 'Erreur lors de la création de l\'expédition';
      enqueueSnackbar(errorMessage, { variant: 'error' });
    }
  };

  const updateStatutExpedition = async (id, newStatut) => {
    try {
      await dataService.expedition.updateExpeditionStatus(id, newStatut);
      loadData();
      enqueueSnackbar('Statut mis à jour avec succès', { variant: 'success' });
    } catch (error) {
      console.error('Error updating status:', error);
      const errorMessage = error.response?.data?.message || 'Erreur lors de la mise à jour du statut';
      enqueueSnackbar(errorMessage, { variant: 'error' });
    }
  };

  const uploadDocuments = async () => {
    if (!selectedExpeditionForDocuments || files.length === 0) return;

    try {
      await dataService.expedition.uploadExpeditionDocuments(selectedExpeditionForDocuments.id, files);
      setOpenDocumentDialog(false);
      setFiles([]);
      setSelectedExpeditionForDocuments(null);
      enqueueSnackbar('Documents téléchargés avec succès', { variant: 'success' });
      loadData(); // Refresh to show new documents
    } catch (error) {
      console.error('Error uploading documents:', error);
      const errorMessage = error.response?.data?.message || 'Erreur lors du téléchargement des documents';
      enqueueSnackbar(errorMessage, { variant: 'error' });
    }
  };

  const resetForm = () => {
    setFormData({
      projetId: '',
      bonCommandeId: '',
      dateExpedition: dayjs(),
      transporteur: '',
      numeroSuivi: '',
      dateLivraisonPrevue: null,
      destinataire: '',
      adresseLivraison: '',
      notes: '',
      lignes: []
    });
    setBonsCommande([]);
    setSelectedOrder(null);
    setSelectedProject(null);
  };

  const handleDeleteClick = (expedition) => {
    setExpeditionToDelete(expedition);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!expeditionToDelete) return;
    
    try {
      await dataService.expedition.deleteExpedition(expeditionToDelete.id);
      setExpeditions(prev => prev.filter(e => e.id !== expeditionToDelete.id));
      enqueueSnackbar('Expédition supprimée avec succès', { variant: 'success' });
    } catch (error) {
      console.error('Error deleting expedition:', error);
      const errorMessage = error.response?.data?.message || 'Erreur lors de la suppression';
      enqueueSnackbar(errorMessage, { variant: 'error' });
    } finally {
      setDeleteDialogOpen(false);
      setExpeditionToDelete(null);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setExpeditionToDelete(null);
  };

  const handleStatusMenuOpen = (event, expedition) => {
    setStatusMenuAnchor(event.currentTarget);
    setSelectedExpeditionForStatus(expedition);
  };

  const handleStatusMenuClose = () => {
    setStatusMenuAnchor(null);
    setSelectedExpeditionForStatus(null);
  };

  const handleOpenDialog = async (expedition = null) => {
    setEditingExpedition(expedition);
    if (expedition) {
      try {
        // For editing, load the specific project and its data
        const project = projects.find(p => p.id === expedition.projetId);
        setSelectedProject(project);
        
        // Load purchase orders for the project
        await loadBonsCommandeByProject(expedition.projetId);
        
        const order = bonsCommande.find(o => o.id === expedition.bonCommandeId);
        setSelectedOrder(order);

        // Set form data for editing
        setFormData({
          projetId: expedition.projetId,
          bonCommandeId: expedition.bonCommandeId,
          dateExpedition: expedition.dateExpedition ? dayjs(expedition.dateExpedition) : dayjs(),
          transporteur: expedition.transporteur || '',
          numeroSuivi: expedition.numeroSuivi || '',
          dateLivraisonPrevue: expedition.dateLivraisonPrevue ? dayjs(expedition.dateLivraisonPrevue) : null,
          destinataire: expedition.destinataire || '',
          adresseLivraison: expedition.adresseLivraison || '',
          notes: expedition.notes || '',
          lignes: expedition.lignes || []
        });
      } catch (error) {
        console.error('Error loading data for editing:', error);
        enqueueSnackbar('Erreur lors du chargement des données', { variant: 'error' });
      }
    } else {
      resetForm();
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingExpedition(null);
    resetForm();
  };

  const getActiveStep = (statut) => {
    return statusSteps.indexOf(statut);
  };

  const calculateExpeditionStats = () => {
    const total = expeditions.length;
    const enPreparation = expeditions.filter(e => e.statut === 'EN_PREPARATION').length;
    const prete = expeditions.filter(e => e.statut === 'PRETE').length;
    const expediee = expeditions.filter(e => e.statut === 'EXPEDIEE').length;
    const enTransit = expeditions.filter(e => e.statut === 'EN_TRANSIT').length;
    const livree = expeditions.filter(e => e.statut === 'LIVREE').length;
    
    const today = dayjs();
    const enRetard = expeditions.filter(e => {
      if (!e.dateLivraisonPrevue) return false;
      return dayjs(e.dateLivraisonPrevue).isBefore(today, 'day') && e.statut !== 'LIVREE';
    }).length;

    return {
      total,
      enPreparation,
      prete,
      expediee,
      enTransit,
      livree,
      enRetard,
      tauxLivraison: total > 0 ? Math.round((livree / total) * 100) : 0,
    };
  };

  // Filter expeditions to only show those from projects the user can access
  const filteredExpeditions = expeditions.filter(expedition => {
    const userCanViewProject = eligibleProjects.some(project => 
      project.id === expedition.projetId && project.isEligible
    );
    
    const matchesSearch = expedition.numeroExpedition?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          expedition.transporteur?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          expedition.numeroSuivi?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          expedition.destinataire?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          expedition.projetReference?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = selectedStatus === 'all' || expedition.statut === selectedStatus;
    
    return userCanViewProject && matchesSearch && matchesStatus;
  });

  const columns = [
    {
      field: 'numeroExpedition',
      headerName: 'N° Expédition',
      width: 150,
    },
    {
      field: 'projetReference',
      headerName: 'Projet',
      width: 150,
      renderCell: (params) => params.row.projetReference || '-',
    },
    {
      field: 'transporteur',
      headerName: 'Transporteur',
      width: 140,
    },
    {
      field: 'numeroSuivi',
      headerName: 'N° Suivi',
      width: 140,
      renderCell: (params) => params.value || '-',
    },
    {
      field: 'destinataire',
      headerName: 'Destinataire',
      width: 150,
      renderCell: (params) => params.value || '-',
    },
    {
      field: 'dateExpedition',
      headerName: 'Date expédition',
      width: 150,
      renderCell: (params) => {
        if (!params.value) return '';
        return dayjs(params.value).format('DD/MM/YYYY HH:mm');
      },
    },
    {
      field: 'dateLivraisonPrevue',
      headerName: 'Livraison prévue',
      width: 140,
      renderCell: (params) => {
        if (!params.value) return '';
        return dayjs(params.value).format('DD/MM/YYYY');
      },
    },
    {
      field: 'statut',
      headerName: 'Statut',
      width: 130,
      renderCell: (params) => (
        <Chip
          label={statusConfig[params.value]?.label || params.value}
          color={statusConfig[params.value]?.color || 'default'}
          size="small"
        />
      ),
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 180,
      sortable: false,
      renderCell: (params) => (
        <Box>
          <Tooltip title="Voir détails">
            <IconButton size="small" onClick={() => setViewDetails(params.row)}>
              <Visibility fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Upload documents">
            <IconButton 
              size="small" 
              onClick={() => {
                setSelectedExpeditionForDocuments(params.row);
                setOpenDocumentDialog(true);
              }}
            >
              <FileUpload fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Modifier">
            <IconButton 
              size="small" 
              onClick={() => handleOpenDialog(params.row)}
              disabled={params.row.statut === 'LIVREE' || !canCreateExpedition()}
            >
              <Edit fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Actions statut">
            <IconButton 
              size="small" 
              onClick={(e) => handleStatusMenuOpen(e, params.row)}
              disabled={!canCreateExpedition()}
            >
              <MoreVert fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Supprimer">
            <IconButton 
              size="small" 
              onClick={() => handleDeleteClick(params.row)}
              color="error"
              disabled={params.row.statut === 'LIVREE' || !canCreateExpedition()}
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

  const stats = calculateExpeditionStats();
  const userCanCreate = canCreateExpedition();
  const eligibleProjectsForCreation = getEligibleProjectsForCreation();
  const eligibleProjectsForViewing = getEligibleProjectsForViewing();

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Header */}
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
            <Typography variant="h4" fontWeight="bold">
              Expéditions ({filteredExpeditions.length})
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
                Nouvelle expédition
              </Button>
            </Box>
          </Box>

          {/* User Role Info */}
          {!userCanCreate && (
            <Alert severity="info" sx={{ mb: 2 }}>
              Vous n'avez pas les droits pour créer des expéditions. Seuls les utilisateurs avec le rôle LOGISTIQUE ou ADMIN peuvent créer des expéditions.
            </Alert>
          )}

          {eligibleProjectsForCreation.length === 0 && userCanCreate && (
            <Alert severity="info" sx={{ mb: 2 }}>
              Aucun projet disponible pour créer une expédition. Les projets doivent avoir le jalon "Expédition" en cours et vous devez y être assigné.
            </Alert>
          )}

          {/* Filters */}
          <Paper sx={{ p: 2, mb: 3 }}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={6}>
                <TextField
                  fullWidth
                  variant="outlined"
                  placeholder="Rechercher par numéro d'expédition, transporteur, suivi, destinataire..."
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
                    {Object.entries(statusConfig).map(([key, config]) => (
                      <MenuItem key={key} value={key}>
                        {config.label}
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
                    <LocalShipping color="primary" />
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
                        En préparation
                      </Typography>
                      <Typography variant="h6">
                        {stats.enPreparation}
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
                        En transit
                      </Typography>
                      <Typography variant="h6">
                        {stats.enTransit}
                      </Typography>
                    </Box>
                    <Assignment color="info" />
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
                        Livrées
                      </Typography>
                      <Typography variant="h6">
                        {stats.livree}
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
                        En retard
                      </Typography>
                      <Typography variant="h6" color="error">
                        {stats.enRetard}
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
                        Taux livraison
                      </Typography>
                      <Typography variant="h6">
                        {stats.tauxLivraison}%
                      </Typography>
                    </Box>
                    <CalendarToday color="primary" />
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* No Data Alert */}
          {filteredExpeditions.length === 0 && (
            <Alert severity="info" sx={{ mb: 3 }}>
              {searchTerm || selectedStatus !== 'all'
                ? 'Aucune expédition trouvée avec ces critères.' 
                : eligibleProjectsForViewing.length === 0 
                  ? 'Aucun projet accessible.'
                  : 'Aucune expédition enregistrée.'}
            </Alert>
          )}

          {/* Data Table */}
          {eligibleProjectsForViewing.length > 0 && (
            <Paper sx={{ height: 600, width: '100%' }}>
              <DataGrid
                rows={filteredExpeditions}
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
              {editingExpedition ? 'Modifier l\'expédition' : 'Nouvelle expédition'}
            </DialogTitle>
            <DialogContent>
              <Grid container spacing={2} sx={{ mt: 1 }}>
                {/* Project Selection */}
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Projet *</InputLabel>
                    <Select
                      value={formData.projetId}
                      onChange={(e) => {
                        handleProjectSelect(e.target.value);
                      }}
                      label="Projet *"
                      disabled={!!editingExpedition}
                    >
                      {!editingExpedition && eligibleProjectsForCreation.length === 0 && (
                        <MenuItem disabled>
                          Aucun projet éligible
                        </MenuItem>
                      )}
                      {!editingExpedition ? (
                        // For new expeditions, only show projects where user can create expeditions
                        eligibleProjectsForCreation.map(project => (
                          <MenuItem key={project.id} value={project.id}>
                            <Box>
                              <Typography variant="body2" fontWeight="bold">
                                {project.referenceProjet} - {project.nomProjet}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                Client: {project.clientNom}
                              </Typography>
                            </Box>
                          </MenuItem>
                        ))
                      ) : (
                        // For editing, show the current project
                        projects.filter(p => p.id === formData.projetId).map(project => (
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
                            <Typography>Chargement des commandes...</Typography>
                          </Box>
                        </Alert>
                      </Box>
                    )}
                  </FormControl>
                </Grid>

                {/* Bon de commande */}
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Bon de commande (Optionnel)</InputLabel>
                    <Select
                      value={formData.bonCommandeId}
                      onChange={async (e) => {
                        setFormData({...formData, bonCommandeId: e.target.value});
                        // Auto-load articles when bon commande is selected
                        await loadLignesCommande(e.target.value);
                      }}
                      label="Bon de commande (Optionnel)"
                      disabled={!formData.projetId || loadingPurchaseOrder}
                    >
                      <MenuItem value="">-- Optionnel --</MenuItem>
                      {bonsCommande.map((bc) => (
                        <MenuItem key={bc.id} value={bc.id}>
                          {bc.numeroBon} - {bc.fournisseurNom} 
                          {bc.lignes && ` (${bc.lignes.length} articles)`}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Transporteur *"
                    value={formData.transporteur}
                    onChange={(e) => setFormData({...formData, transporteur: e.target.value})}
                    required
                    placeholder="Ex: DHL, FedEx, UPS..."
                  />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="N° de Suivi"
                    value={formData.numeroSuivi}
                    onChange={(e) => setFormData({...formData, numeroSuivi: e.target.value})}
                    placeholder="Numéro de tracking"
                  />
                </Grid>
                <Grid item xs={12} md={4}>
                  <DatePicker
                    label="Date Livraison Prévue"
                    value={formData.dateLivraisonPrevue}
                    onChange={(newValue) => setFormData({...formData, dateLivraisonPrevue: newValue})}
                    renderInput={(params) => <TextField {...params} fullWidth />}
                  />
                </Grid>
                
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    label="Destinataire"
                    value={formData.destinataire}
                    onChange={(e) => setFormData({...formData, destinataire: e.target.value})}
                    placeholder="Nom du destinataire"
                    helperText="Rempli automatiquement avec le nom du client du projet"
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    fullWidth
                    multiline
                    rows={2}
                    label="Adresse de Livraison"
                    value={formData.adresseLivraison}
                    onChange={(e) => setFormData({...formData, adresseLivraison: e.target.value})}
                    placeholder="Adresse complète"
                  />
                </Grid>
                
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    label="Notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({...formData, notes: e.target.value})}
                    placeholder="Instructions spéciales, remarques..."
                  />
                </Grid>

                {/* Articles à expédier */}
                <Grid item xs={12}>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mt={2} mb={1}>
                    <Typography variant="h6">
                      Articles à Expédier ({formData.lignes.length})
                    </Typography>
                    <Button 
                      variant="outlined" 
                      size="small"
                      startIcon={<Add />}
                      onClick={addLigne}
                      disabled={!formData.projetId}
                    >
                      Ajouter manuellement
                    </Button>
                  </Box>
                  
                  {formData.bonCommandeId && (
                    <Alert severity="info" sx={{ mb: 2 }}>
                      Les articles sont chargés automatiquement depuis le bon de commande sélectionné. 
                      Vous pouvez modifier les quantités et ajouter des numéros de série/lot.
                    </Alert>
                  )}
                  
                  {!formData.bonCommandeId && formData.projetId && (
                    <Alert severity="info" sx={{ mb: 2 }}>
                      Sélectionnez un bon de commande pour charger automatiquement les articles, 
                      ou ajoutez-les manuellement.
                    </Alert>
                  )}
                </Grid>

                {formData.lignes.map((ligne, index) => (
                  <Grid item xs={12} key={index}>
                    <Card variant="outlined">
                      <CardContent>
                        <Grid container spacing={2} alignItems="center">
                          <Grid item xs={12} md={3}>
                            <TextField
                              fullWidth
                              size="small"
                              label="Référence"
                              value={ligne.reference}
                              onChange={(e) => updateLigne(index, 'reference', e.target.value)}
                              placeholder="Référence article"
                              required
                              disabled={!!ligne.ligneCommandeId} // Disable if auto-loaded from purchase order
                            />
                          </Grid>
                          <Grid item xs={12} md={4}>
                            <TextField
                              fullWidth
                              size="small"
                              label="Désignation"
                              value={ligne.designation}
                              onChange={(e) => updateLigne(index, 'designation', e.target.value)}
                              placeholder="Nom de l'article"
                              required
                              disabled={!!ligne.ligneCommandeId} // Disable if auto-loaded from purchase order
                            />
                          </Grid>
                          <Grid item xs={6} md={2}>
                            <TextField
                              fullWidth
                              size="small"
                              type="number"
                              label="Quantité"
                              value={ligne.quantiteExpediee}
                              onChange={(e) => updateLigne(index, 'quantiteExpediee', parseInt(e.target.value) || 0)}
                              inputProps={{ min: 1 }}
                            />
                          </Grid>
                          <Grid item xs={6} md={2}>
                            <TextField
                              fullWidth
                              size="small"
                              label="N° Série"
                              value={ligne.numeroSerie}
                              onChange={(e) => updateLigne(index, 'numeroSerie', e.target.value)}
                              placeholder="Optionnel"
                            />
                          </Grid>
                          <Grid item xs={6} md={1}>
                            <IconButton
                              color="error"
                              size="small"
                              onClick={() => removeLigne(index)}
                            >
                              <Delete />
                            </IconButton>
                          </Grid>
                        </Grid>
                        {ligne.ligneCommandeId && (
                          <Box sx={{ mt: 1, p: 1, bgcolor: 'success.light', borderRadius: 1 }}>
                            <Typography variant="caption" color="success.dark">
                              ✓ Chargé automatiquement depuis le bon de commande
                            </Typography>
                          </Box>
                        )}
                      </CardContent>
                    </Card>
                  </Grid>
                ))}

                {formData.projetId && formData.lignes.length === 0 && (
                  <Grid item xs={12}>
                    <Alert severity="info">
                      {formData.bonCommandeId 
                        ? 'Aucun article trouvé dans ce bon de commande. Ajoutez-les manuellement.'
                        : 'Aucun article ajouté. Sélectionnez un bon de commande ou ajoutez des articles manuellement.'
                      }
                    </Alert>
                  </Grid>
                )}
              </Grid>
            </DialogContent>
            <DialogActions>
              <Button onClick={handleCloseDialog}>Annuler</Button>
              <Button 
                onClick={createExpedition} 
                variant="contained" 
                startIcon={<LocalShipping />}
                disabled={!formData.projetId || !formData.transporteur || formData.lignes.length === 0 || formData.lignes.some(l => !l.reference || !l.designation)}
              >
                {editingExpedition ? 'Modifier' : 'Créer l\'Expédition'}
              </Button>
            </DialogActions>
          </Dialog>

          {/* Upload Documents Dialog */}
          <Dialog open={openDocumentDialog} onClose={() => setOpenDocumentDialog(false)} maxWidth="sm" fullWidth>
            <DialogTitle>Ajouter des Documents</DialogTitle>
            <DialogContent>
              <Box sx={{ mt: 2 }}>
                <input
                  type="file"
                  multiple
                  onChange={(e) => setFiles(Array.from(e.target.files))}
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  style={{ display: 'none' }}
                  id="file-upload"
                />
                <label htmlFor="file-upload">
                  <Button
                    variant="outlined"
                    component="span"
                    startIcon={<UploadFile />}
                    fullWidth
                  >
                    Sélectionner des fichiers
                  </Button>
                </label>
                
                <Typography variant="caption" display="block" sx={{ mt: 1, mb: 2 }}>
                  Formats acceptés: PDF, Images, Word. Plusieurs fichiers possibles.
                </Typography>
                
                {files.length > 0 && (
                  <Box>
                    <Typography variant="subtitle2" gutterBottom>
                      Fichiers sélectionnés:
                    </Typography>
                    <List dense>
                      {files.map((file, index) => (
                        <ListItem key={index}>
                          <ListItemText 
                            primary={file.name} 
                            secondary={`${(file.size / 1024).toFixed(2)} KB`}
                          />
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                )}
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => {
                setOpenDocumentDialog(false);
                setFiles([]);
                setSelectedExpeditionForDocuments(null);
              }}>
                Annuler
              </Button>
              <Button 
                onClick={uploadDocuments}
                variant="contained"
                disabled={files.length === 0}
                startIcon={<FileUpload />}
              >
                Télécharger
              </Button>
            </DialogActions>
          </Dialog>

          {/* View Details Dialog */}
          <Dialog open={!!viewDetails} onClose={() => setViewDetails(null)} maxWidth="lg" fullWidth>
            <DialogTitle>
              Détails de l'expédition {viewDetails?.numeroExpedition}
            </DialogTitle>
            <DialogContent>
              {viewDetails && (
                <Grid container spacing={3}>
                  <Grid item xs={12}>
                    <Stepper activeStep={getActiveStep(viewDetails.statut)} alternativeLabel>
                      {statusSteps.map((step) => (
                        <Step key={step}>
                          <StepLabel>{statusConfig[step]?.label}</StepLabel>
                        </Step>
                      ))}
                    </Stepper>
                  </Grid>
                  
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="text.secondary">N° Expédition</Typography>
                    <Typography variant="body1" fontWeight="medium">
                      {viewDetails.numeroExpedition}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="text.secondary">Projet</Typography>
                    <Typography variant="body1">
                      {viewDetails.projetReference || '-'}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="text.secondary">Transporteur</Typography>
                    <Typography variant="body1">
                      {viewDetails.transporteur}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="text.secondary">N° de Suivi</Typography>
                    <Typography variant="body1">
                      {viewDetails.numeroSuivi || '-'}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="text.secondary">Date d'expédition</Typography>
                    <Typography>
                      {viewDetails.dateExpedition && dayjs(viewDetails.dateExpedition).format('DD/MM/YYYY HH:mm')}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="text.secondary">Livraison prévue</Typography>
                    <Typography>
                      {viewDetails.dateLivraisonPrevue && dayjs(viewDetails.dateLivraisonPrevue).format('DD/MM/YYYY')}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="text.secondary">Destinataire</Typography>
                    <Typography>{viewDetails.destinataire || '-'}</Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="text.secondary">Statut</Typography>
                    <Chip
                      label={statusConfig[viewDetails.statut]?.label || viewDetails.statut}
                      color={statusConfig[viewDetails.statut]?.color || 'default'}
                    />
                  </Grid>
                  {viewDetails.notes && (
                    <Grid item xs={12}>
                      <Typography variant="subtitle2" color="text.secondary">Notes</Typography>
                      <Typography sx={{ whiteSpace: 'pre-wrap' }}>{viewDetails.notes}</Typography>
                    </Grid>
                  )}
                  <Grid item xs={12}>
                    <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                      Articles expédiés
                    </Typography>
                    {viewDetails.lignes && viewDetails.lignes.length > 0 ? (
                      <TableContainer component={Paper} variant="outlined">
                        <Table size="small">
                          <TableHead>
                            <TableRow>
                              <TableCell>Référence</TableCell>
                              <TableCell>Désignation</TableCell>
                              <TableCell align="center">Quantité</TableCell>
                              <TableCell>N° Série</TableCell>
                              <TableCell>N° Lot</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {viewDetails.lignes.map((ligne, index) => (
                              <TableRow key={index}>
                                <TableCell>{ligne.reference}</TableCell>
                                <TableCell>{ligne.designation}</TableCell>
                                <TableCell align="center">{ligne.quantiteExpediee}</TableCell>
                                <TableCell>{ligne.numeroSerie || '-'}</TableCell>
                                <TableCell>{ligne.numeroLot || '-'}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    ) : (
                      <Typography color="text.secondary">Aucun article expédié</Typography>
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
            {selectedExpeditionForStatus && selectedExpeditionForStatus.statut === 'EN_PREPARATION' && (
              <MenuItem onClick={() => updateStatutExpedition(selectedExpeditionForStatus.id, 'PRETE')}>
                <Box display="flex" alignItems="center" gap={1}>
                  <Assignment color="info" />
                  <span>Marquer comme prête</span>
                </Box>
              </MenuItem>
            )}
            {selectedExpeditionForStatus && selectedExpeditionForStatus.statut === 'PRETE' && (
              <MenuItem onClick={() => updateStatutExpedition(selectedExpeditionForStatus.id, 'EXPEDIEE')}>
                <Box display="flex" alignItems="center" gap={1}>
                  <LocalShipping color="primary" />
                  <span>Marquer comme expédiée</span>
                </Box>
              </MenuItem>
            )}
            {selectedExpeditionForStatus && selectedExpeditionForStatus.statut === 'EXPEDIEE' && (
              <MenuItem onClick={() => updateStatutExpedition(selectedExpeditionForStatus.id, 'LIVREE')}>
                <Box display="flex" alignItems="center" gap={1}>
                  <CheckCircle color="success" />
                  <span>Marquer comme livrée</span>
                </Box>
              </MenuItem>
            )}
          </Menu>

          {/* Delete Confirmation Dialog */}
          <Dialog open={deleteDialogOpen} onClose={handleDeleteCancel}>
            <DialogTitle>Confirmer la suppression</DialogTitle>
            <DialogContent>
              <Typography>
                Êtes-vous sûr de vouloir supprimer l'expédition{' '}
                <strong>{expeditionToDelete?.numeroExpedition}</strong> ?
              </Typography>
              <Alert severity="warning" sx={{ mt: 2 }}>
                {expeditionToDelete?.statut === 'LIVREE' 
                  ? 'Impossible de supprimer une expédition livrée.'
                  : 'Cette action est irréversible.'}
              </Alert>
            </DialogContent>
            <DialogActions>
              <Button onClick={handleDeleteCancel}>Annuler</Button>
              <Button 
                onClick={handleDeleteConfirm} 
                color="error" 
                variant="contained"
                disabled={expeditionToDelete?.statut === 'LIVREE'}
                startIcon={<Delete />}
              >
                Supprimer
              </Button>
            </DialogActions>
          </Dialog>
        </motion.div>
      </Container>
    </LocalizationProvider>
  );
}

export default Expeditions;