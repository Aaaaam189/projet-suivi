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
  Tooltip,
  Tabs,
  Tab,
  Badge,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import {
  Add,
  Search,
  Edit,
  Delete,
  Refresh,
  Inventory,
  CheckCircle,
  Schedule,
  Visibility,
  Upload,
  ShoppingCart,
  LocalShipping,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useSnackbar } from 'notistack';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import dataService from '../../services/dataService';

const validationSchema = Yup.object({
  projetId: Yup.number().required('Projet requis'),
  reference: Yup.string().required('Référence requise'),
  designation: Yup.string().required('Désignation requise'),
  quantite: Yup.number().min(1, 'Quantité minimum 1').required('Quantité requise'),
  unite: Yup.string(),
  prixUnitaire: Yup.number().min(0, 'Prix positif'),
  fournisseurPrevu: Yup.string(),
  specifications: Yup.string(),
});

// Status mapping
const statutColors = {
  A_COMMANDER: 'warning',
  COMMANDE: 'info',
  PARTIELLEMENT_RECU: 'primary',
  RECU: 'success',
  ANNULE: 'error',
};

const statutLabels = {
  A_COMMANDER: 'À commander',
  COMMANDE: 'Commandé',
  PARTIELLEMENT_RECU: 'Partiellement reçu',
  RECU: 'Reçu',
  ANNULE: 'Annulé',
};

// Tab values
const TabValues = {
  ALL: 'all',
  TO_ORDER: 'a_commander',
  ORDERED: 'commande',
  RECEIVED: 'recu',
};

function Nomenclatures() {
  const { enqueueSnackbar } = useSnackbar();
  const [nomenclatures, setNomenclatures] = useState([]);
  const [projects, setProjects] = useState([]);
  const [eligibleProjects, setEligibleProjects] = useState([]);
  const [accessibleProjects, setAccessibleProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProject, setSelectedProject] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [openDialog, setOpenDialog] = useState(false);
  const [editingNomenclature, setEditingNomenclature] = useState(null);
  const [viewDetails, setViewDetails] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [nomenclatureToDelete, setNomenclatureToDelete] = useState(null);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedProjectForUpload, setSelectedProjectForUpload] = useState('');
  const [excelFile, setExcelFile] = useState(null);
  const [activeTab, setActiveTab] = useState(TabValues.ALL);
  const [currentUser, setCurrentUser] = useState(null);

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

  const loadData = async () => {
    setLoading(true);
    try {
      // Load all projects first
      const projectsData = await dataService.getAllProjects();
      setProjects(Array.isArray(projectsData) ? projectsData : []);
      
      // For CHEF_PROJET, only show projects where they are the chef
      const userProjects = await filterProjectsByUserRole(projectsData);
      setAccessibleProjects(userProjects);
      
      // Load nomenclatures using the new secured endpoint
      await loadAllNomenclatures();
      
      // Load eligible projects for adding new nomenclatures
      await loadEligibleProjects(userProjects);
      
    } catch (error) {
      enqueueSnackbar('Erreur lors du chargement des données', { variant: 'error' });
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  // NEW: Load nomenclatures using the secured endpoint
  const loadAllNomenclatures = async () => {
    try {
      const allNomenclatures = await dataService.getAllNomenclatures();
      
      // Enrich nomenclatures with project information
      const enrichedNomenclatures = allNomenclatures.map(nomenclature => {
        const project = projects.find(p => p.id === nomenclature.projetId);
        return {
          ...nomenclature,
          projetNom: project?.nom || project?.referenceProjet || `Projet ${nomenclature.projetId}`,
          projetReference: project?.referenceProjet
        };
      });
      
      setNomenclatures(enrichedNomenclatures);
      
    } catch (error) {
      console.error('Error loading nomenclatures:', error);
      enqueueSnackbar('Erreur lors du chargement des nomenclatures', { variant: 'error' });
      setNomenclatures([]);
    }
  };

  const filterProjectsByUserRole = async (projectsData) => {
    if (!currentUser) return [];
    
    const userRole = currentUser.role;
    const userId = currentUser.id;
    
    if (userRole === 'ROLE_ADMIN') {
      // ADMIN can see all projects
      return projectsData;
    } else if (userRole === 'ROLE_CHEF_PROJET') {
      // CHEF_PROJET can only see projects where they are assigned as chef
      return projectsData.filter(project => 
        project.chefProjetId === userId || project.chefProjet?.id === userId
      );
    } else if (userRole === 'ROLE_ACHETEUR') {
      // ACHETEUR can see all projects (or implement your specific logic)
      return projectsData;
    } else {
      // Other roles - only show projects they're assigned to via milestones
      const accessible = [];
      for (const project of projectsData) {
        try {
          const milestones = await dataService.getProjectMilestones(project.id);
          const userAssigned = milestones.some(milestone => milestone.assignedUserId === userId);
          if (userAssigned) {
            accessible.push(project);
          }
        } catch (error) {
          // Skip projects where we can't load milestones
          console.log(`Cannot load milestones for project ${project.id}`);
        }
      }
      return accessible;
    }
  };

  const loadEligibleProjects = async (accessibleProjectsData) => {
    try {
      const eligible = [];
      
      for (const project of accessibleProjectsData) {
        try {
          const milestones = await dataService.getProjectMilestones(project.id);
          
          // Look for SAISIE_NOMENCLATURE milestone
          const nomenclatureMilestone = milestones.find(m => m.type === 'SAISIE_NOMENCLATURE');
          
          // A project is eligible if it has a SAISIE_NOMENCLATURE milestone that is EN_COURS or not started yet
          if (nomenclatureMilestone) {
            eligible.push({
              ...project,
              nomenclatureMilestone,
              isEligible: nomenclatureMilestone.statut === 'EN_COURS' || 
                         nomenclatureMilestone.statut === 'A_FAIRE' ||
                         !nomenclatureMilestone.statut
            });
          } else {
            // If no specific milestone, consider it eligible for CHEF_PROJET and ADMIN
            if (currentUser?.role === 'ROLE_CHEF_PROJET' || currentUser?.role === 'ROLE_ADMIN') {
              eligible.push({
                ...project,
                nomenclatureMilestone: null,
                isEligible: true
              });
            }
          }
        } catch (error) {
          console.error(`Error loading milestones for project ${project.id}:`, error);
          // If we can't load milestones, allow creation for CHEF_PROJET and ADMIN
          if (currentUser?.role === 'ROLE_CHEF_PROJET' || currentUser?.role === 'ROLE_ADMIN') {
            eligible.push({
              ...project,
              nomenclatureMilestone: null,
              isEligible: true
            });
          }
        }
      }
      
      setEligibleProjects(eligible);
      
    } catch (error) {
      console.error('Error loading eligible projects:', error);
      setEligibleProjects([]);
    }
  };

  const getEligibleProjectsForCreation = () => {
    return eligibleProjects.filter(project => project.isEligible);
  };

  // Add this column to show project information
  const columns = [
    {
      field: 'projetReference',
      headerName: 'Projet',
      width: 120,
      renderCell: (params) => params.value || params.row.projetNom || `Projet ${params.row.projetId}`,
    },
    {
      field: 'reference',
      headerName: 'Référence',
      width: 120,
    },
    {
      field: 'designation',
      headerName: 'Désignation',
      flex: 1,
      minWidth: 200,
    },
    {
      field: 'quantite',
      headerName: 'Quantité',
      width: 100,
      align: 'right',
    },
    {
      field: 'unite',
      headerName: 'Unité',
      width: 80,
    },
    {
      field: 'prixUnitaire',
      headerName: 'Prix unitaire',
      width: 120,
      align: 'right',
      renderCell: (params) => formatCurrency(params.value),
    },
    {
      field: 'fournisseurPrevu',
      headerName: 'Fournisseur',
      width: 150,
      renderCell: (params) => params.value || '-',
    },
    {
      field: 'statut',
      headerName: 'Statut',
      width: 160,
      renderCell: (params) => (
        <Chip
          label={statutLabels[params.value] || params.value}
          color={statutColors[params.value] || 'default'}
          size="small"
        />
      ),
    },
    {
      field: 'quantiteRecue',
      headerName: 'Reçu',
      width: 80,
      align: 'right',
      renderCell: (params) => `${params.value || 0}/${params.row.quantite}`,
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 120,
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
              disabled={params.row.statut === 'COMMANDE' || params.row.statut === 'RECU'}
            >
              <Edit fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Supprimer">
            <IconButton 
              size="small" 
              onClick={() => handleDeleteClick(params.row)}
              color="error"
              disabled={params.row.bonCommandeId != null}
            >
              <Delete fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  const handleSubmit = async (values, { setSubmitting, resetForm }) => {
    try {
      const nomenclatureData = {
        projetId: parseInt(values.projetId),
        reference: values.reference,
        designation: values.designation,
        quantite: parseInt(values.quantite),
        unite: values.unite || '',
        prixUnitaire: values.prixUnitaire ? parseFloat(values.prixUnitaire) : null,
        fournisseurPrevu: values.fournisseurPrevu || '',
        specifications: values.specifications || '',
      };

      if (editingNomenclature) {
        const updatedNomenclature = await dataService.updateNomenclature(editingNomenclature.id, nomenclatureData);
        setNomenclatures(prev => prev.map(n => 
          n.id === editingNomenclature.id ? updatedNomenclature : n
        ));
        enqueueSnackbar('Article modifié avec succès', { variant: 'success' });
      } else {
        const newNomenclature = await dataService.createNomenclature(nomenclatureData);
        setNomenclatures(prev => [...prev, newNomenclature]);
        enqueueSnackbar('Article créé avec succès', { variant: 'success' });
      }
      
      handleCloseDialog();
      resetForm();
    } catch (error) {
      console.error('Error saving nomenclature:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Erreur lors de l\'enregistrement';
      enqueueSnackbar(errorMessage, { variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClick = (nomenclature) => {
    setNomenclatureToDelete(nomenclature);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!nomenclatureToDelete) return;
    
    try {
      await dataService.deleteNomenclature(nomenclatureToDelete.id);
      setNomenclatures(prev => prev.filter(n => n.id !== nomenclatureToDelete.id));
      enqueueSnackbar('Article supprimé avec succès', { variant: 'success' });
    } catch (error) {
      console.error('Error deleting nomenclature:', error);
      const errorMessage = error.response?.data?.message || 'Erreur lors de la suppression';
      enqueueSnackbar(errorMessage, { variant: 'error' });
    } finally {
      setDeleteDialogOpen(false);
      setNomenclatureToDelete(null);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setNomenclatureToDelete(null);
  };

  const handleUploadExcel = async () => {
    if (!selectedProjectForUpload || !excelFile) return;

    try {
      const formData = new FormData();
      formData.append('file', excelFile);

      const importedNomenclatures = await dataService.uploadNomenclatureExcel(selectedProjectForUpload, formData);
      setNomenclatures(prev => [...prev, ...importedNomenclatures]);
      enqueueSnackbar(`${importedNomenclatures.length} articles importés avec succès`, { variant: 'success' });
      setUploadDialogOpen(false);
      setSelectedProjectForUpload('');
      setExcelFile(null);
    } catch (error) {
      console.error('Error uploading Excel:', error);
      const errorMessage = error.response?.data?.message || 'Erreur lors de l\'import Excel';
      enqueueSnackbar(errorMessage, { variant: 'error' });
    }
  };

  const handleOpenDialog = (nomenclature = null) => {
    setEditingNomenclature(nomenclature);
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingNomenclature(null);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
    }).format(amount || 0);
  };

  const calculateNomenclatureStats = () => {
    const total = nomenclatures.length;
    const aCommander = nomenclatures.filter(n => n.statut === 'A_COMMANDER').length;
    const commande = nomenclatures.filter(n => n.statut === 'COMMANDE').length;
    const partiellementRecu = nomenclatures.filter(n => n.statut === 'PARTIELLEMENT_RECU').length;
    const recu = nomenclatures.filter(n => n.statut === 'RECU').length;
    const annule = nomenclatures.filter(n => n.statut === 'ANNULE').length;

    const montantTotal = nomenclatures.reduce((sum, n) => 
      sum + (n.quantite * (n.prixUnitaire || 0)), 0
    );
    const montantRestant = nomenclatures
      .filter(n => n.statut === 'A_COMMANDER')
      .reduce((sum, n) => sum + (n.quantite * (n.prixUnitaire || 0)), 0);

    return {
      total,
      aCommander,
      commande,
      partiellementRecu,
      recu,
      annule,
      montantTotal,
      montantRestant,
      tauxCompletion: total > 0 ? Math.round(((commande + partiellementRecu + recu) / total) * 100) : 0,
    };
  };

  const getFilteredNomenclatures = () => {
    let filtered = nomenclatures.filter(nomenclature => {
      const matchesSearch = nomenclature.reference?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            nomenclature.designation?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            nomenclature.fournisseurPrevu?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            nomenclature.projetNom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            nomenclature.projetReference?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesProject = selectedProject === 'all' || nomenclature.projetId === parseInt(selectedProject);
      const matchesStatus = selectedStatus === 'all' || nomenclature.statut === selectedStatus;
      
      return matchesSearch && matchesProject && matchesStatus;
    });

    // Apply tab filtering
    switch (activeTab) {
      case TabValues.TO_ORDER:
        filtered = filtered.filter(n => n.statut === 'A_COMMANDER');
        break;
      case TabValues.ORDERED:
        filtered = filtered.filter(n => n.statut === 'COMMANDE');
        break;
      case TabValues.RECEIVED:
        filtered = filtered.filter(n => n.statut === 'RECU' || n.statut === 'PARTIELLEMENT_RECU');
        break;
      default:
        // All items
        break;
    }

    return filtered;
  };

  if (loading) {
    return (
      <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  const stats = calculateNomenclatureStats();
  const filteredNomenclatures = getFilteredNomenclatures();
  const eligibleProjectsForCreation = getEligibleProjectsForCreation();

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
            Nomenclature ({filteredNomenclatures.length})
          </Typography>
          <Box>
            <Tooltip title="Actualiser">
              <IconButton onClick={loadData} sx={{ mr: 1 }}>
                <Refresh />
              </IconButton>
            </Tooltip>
            <Tooltip title="Importer Excel">
              <IconButton 
                onClick={() => setUploadDialogOpen(true)} 
                sx={{ mr: 1 }}
              >
                <Upload />
              </IconButton>
            </Tooltip>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => handleOpenDialog()}
              sx={{
                background: 'linear-gradient(45deg, #1976d2 30%, #42a5f5 90%)',
                boxShadow: '0 3px 5px 2px rgba(33, 150, 243, .3)',
              }}
            >
              Nouvel article
            </Button>
          </Box>
        </Box>

        {accessibleProjects.length === 0 && (
          <Alert severity="info" sx={{ mb: 2 }}>
            Vous n'avez accès à aucun projet avec des nomenclatures.
          </Alert>
        )}

        {/* Filters */}
        <Paper sx={{ p: 2, mb: 3 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                variant="outlined"
                placeholder="Rechercher par référence, désignation, fournisseur ou projet..."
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
            <Grid item xs={12} md={4}>
              <FormControl fullWidth>
                <InputLabel>Projet</InputLabel>
                <Select
                  value={selectedProject}
                  onChange={(e) => setSelectedProject(e.target.value)}
                  label="Projet"
                >
                  <MenuItem value="all">Tous les projets</MenuItem>
                  {accessibleProjects.map(project => (
                    <MenuItem key={project.id} value={project.id}>
                      {project.nom || project.referenceProjet || `Projet ${project.id}`}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={4}>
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

        {/* Tabs */}
        <Paper sx={{ mb: 3 }}>
          <Tabs
            value={activeTab}
            onChange={(e, newValue) => setActiveTab(newValue)}
            variant="scrollable"
            scrollButtons="auto"
          >
            <Tab 
              value={TabValues.ALL} 
              label={
                <Badge badgeContent={stats.total} color="primary" showZero>
                  Tous les articles
                </Badge>
              } 
            />
            <Tab 
              value={TabValues.TO_ORDER} 
              label={
                <Badge badgeContent={stats.aCommander} color="warning">
                  À commander
                </Badge>
              } 
            />
            <Tab 
              value={TabValues.ORDERED} 
              label={
                <Badge badgeContent={stats.commande} color="info">
                  Commandés
                </Badge>
              } 
            />
            <Tab 
              value={TabValues.RECEIVED} 
              label={
                <Badge badgeContent={stats.recu + stats.partiellementRecu} color="success">
                  Reçus
                </Badge>
              } 
            />
          </Tabs>
        </Paper>

        {/* Data Table */}
        {accessibleProjects.length > 0 ? (
          <Paper sx={{ height: 600, width: '100%' }}>
            <DataGrid
              rows={filteredNomenclatures}
              columns={columns}
              pageSize={10}
              rowsPerPageOptions={[10, 25, 50]}
              checkboxSelection={false}
              disableSelectionOnClick
              getRowId={(row) => row.id}
            />
          </Paper>
        ) : (
          <Alert severity="info">
            Aucune nomenclature disponible pour vos projets.
          </Alert>
        )}

        {/* Add/Edit Dialog */}
        <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
          <DialogTitle>
            {editingNomenclature ? 'Modifier l\'article' : 'Nouvel article'}
          </DialogTitle>
          <Formik
            initialValues={{
              projetId: editingNomenclature?.projetId || '',
              reference: editingNomenclature?.reference || '',
              designation: editingNomenclature?.designation || '',
              quantite: editingNomenclature?.quantite || 1,
              unite: editingNomenclature?.unite || 'pcs',
              prixUnitaire: editingNomenclature?.prixUnitaire || '',
              fournisseurPrevu: editingNomenclature?.fournisseurPrevu || '',
              specifications: editingNomenclature?.specifications || '',
            }}
            validationSchema={validationSchema}
            onSubmit={handleSubmit}
            enableReinitialize
          >
            {({ values, errors, touched, handleChange, handleBlur, isSubmitting }) => (
              <Form>
                <DialogContent>
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <FormControl fullWidth error={touched.projetId && Boolean(errors.projetId)}>
                        <InputLabel>Projet *</InputLabel>
                        <Select
                          name="projetId"
                          value={values.projetId}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          label="Projet *"
                          disabled={!!editingNomenclature}
                        >
                          {eligibleProjectsForCreation.length === 0 ? (
                            <MenuItem disabled>
                              Aucun projet éligible
                            </MenuItem>
                          ) : (
                            eligibleProjectsForCreation.map(project => (
                              <MenuItem key={project.id} value={project.id}>
                                <Box>
                                  <Typography variant="body2" fontWeight="bold">
                                    {project.nom || project.referenceProjet || `Projet ${project.id}`}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    Jalon: {project.nomenclatureMilestone?.statut || 'Non défini'}
                                  </Typography>
                                </Box>
                              </MenuItem>
                            ))
                          )}
                        </Select>
                        {eligibleProjectsForCreation.length === 0 && (
                          <Alert severity="info" sx={{ mt: 1 }}>
                            Aucun projet n'est éligible pour ajouter une nomenclature. 
                            Les projets doivent avoir le jalon "Saisie de la nomenclature" en cours.
                          </Alert>
                        )}
                        {touched.projetId && errors.projetId && (
                          <Typography variant="caption" color="error">
                            {errors.projetId}
                          </Typography>
                        )}
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        name="reference"
                        label="Référence *"
                        value={values.reference}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.reference && Boolean(errors.reference)}
                        helperText={touched.reference && errors.reference}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        name="designation"
                        label="Désignation *"
                        value={values.designation}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.designation && Boolean(errors.designation)}
                        helperText={touched.designation && errors.designation}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        type="number"
                        name="quantite"
                        label="Quantité *"
                        value={values.quantite}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.quantite && Boolean(errors.quantite)}
                        helperText={touched.quantite && errors.quantite}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        name="unite"
                        label="Unité"
                        value={values.unite}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder="pcs, kg, m, etc."
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        type="number"
                        name="prixUnitaire"
                        label="Prix unitaire"
                        value={values.prixUnitaire}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.prixUnitaire && Boolean(errors.prixUnitaire)}
                        helperText={touched.prixUnitaire && errors.prixUnitaire}
                        inputProps={{ step: "0.01" }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        name="fournisseurPrevu"
                        label="Fournisseur prévu"
                        value={values.fournisseurPrevu}
                        onChange={handleChange}
                        onBlur={handleBlur}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        name="specifications"
                        label="Spécifications techniques"
                        multiline
                        rows={3}
                        value={values.specifications}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        placeholder="Caractéristiques techniques, dimensions, matériaux..."
                      />
                    </Grid>
                    {values.prixUnitaire && values.quantite && (
                      <Grid item xs={12}>
                        <Alert severity="info">
                          Montant total: {formatCurrency(values.prixUnitaire * values.quantite)}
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
                    disabled={isSubmitting || eligibleProjectsForCreation.length === 0}
                  >
                    {isSubmitting ? 'Enregistrement...' : (editingNomenclature ? 'Modifier' : 'Créer')}
                  </Button>
                </DialogActions>
              </Form>
            )}
          </Formik>
        </Dialog>

        {/* View Details Dialog */}
        <Dialog open={!!viewDetails} onClose={() => setViewDetails(null)} maxWidth="md" fullWidth>
          <DialogTitle>
            Détails de l'article {viewDetails?.reference}
          </DialogTitle>
          <DialogContent>
            {viewDetails && (
              <Grid container spacing={3}>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">Référence</Typography>
                  <Typography variant="body1" fontWeight="medium">
                    {viewDetails.reference}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">Statut</Typography>
                  <Chip
                    label={statutLabels[viewDetails.statut] || viewDetails.statut}
                    color={statutColors[viewDetails.statut] || 'default'}
                  />
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="subtitle2" color="text.secondary">Désignation</Typography>
                  <Typography>{viewDetails.designation}</Typography>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Typography variant="subtitle2" color="text.secondary">Quantité</Typography>
                  <Typography>{viewDetails.quantite} {viewDetails.unite}</Typography>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Typography variant="subtitle2" color="text.secondary">Quantité reçue</Typography>
                  <Typography>{viewDetails.quantiteRecue || 0} {viewDetails.unite}</Typography>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Typography variant="subtitle2" color="text.secondary">Reste à recevoir</Typography>
                  <Typography>{(viewDetails.quantite - (viewDetails.quantiteRecue || 0))} {viewDetails.unite}</Typography>
                </Grid>
                {viewDetails.prixUnitaire && (
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="text.secondary">Prix unitaire</Typography>
                    <Typography>{formatCurrency(viewDetails.prixUnitaire)}</Typography>
                  </Grid>
                )}
                {viewDetails.prixUnitaire && (
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="text.secondary">Montant total</Typography>
                    <Typography variant="h6" color="primary">
                      {formatCurrency(viewDetails.prixUnitaire * viewDetails.quantite)}
                    </Typography>
                  </Grid>
                )}
                {viewDetails.fournisseurPrevu && (
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="text.secondary">Fournisseur prévu</Typography>
                    <Typography>{viewDetails.fournisseurPrevu}</Typography>
                  </Grid>
                )}
                {viewDetails.specifications && (
                  <Grid item xs={12}>
                    <Typography variant="subtitle2" color="text.secondary">Spécifications techniques</Typography>
                    <Typography sx={{ whiteSpace: 'pre-wrap' }}>{viewDetails.specifications}</Typography>
                  </Grid>
                )}
                {viewDetails.bonCommandeId && (
                  <Grid item xs={12}>
                    <Alert severity="info">
                      Cet article est lié à un bon de commande
                    </Alert>
                  </Grid>
                )}
              </Grid>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setViewDetails(null)}>Fermer</Button>
          </DialogActions>
        </Dialog>

        {/* Excel Upload Dialog */}
        <Dialog open={uploadDialogOpen} onClose={() => setUploadDialogOpen(false)}>
          <DialogTitle>Importer nomenclature depuis Excel</DialogTitle>
          <DialogContent>
            <FormControl fullWidth sx={{ mt: 2, mb: 2 }}>
              <InputLabel>Projet *</InputLabel>
              <Select
                value={selectedProjectForUpload}
                onChange={(e) => setSelectedProjectForUpload(e.target.value)}
                label="Projet *"
              >
                {eligibleProjectsForCreation.length === 0 ? (
                  <MenuItem disabled>
                    Aucun projet éligible
                  </MenuItem>
                ) : (
                  eligibleProjectsForCreation.map(project => (
                    <MenuItem key={project.id} value={project.id}>
                      <Box>
                        <Typography variant="body2" fontWeight="bold">
                          {project.nom || project.referenceProjet || `Projet ${project.id}`}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Jalon: {project.nomenclatureMilestone?.statut || 'Non défini'}
                        </Typography>
                      </Box>
                    </MenuItem>
                  ))
                )}
              </Select>
            </FormControl>
            {eligibleProjectsForCreation.length === 0 && (
              <Alert severity="info" sx={{ mt: 1, mb: 2 }}>
                Aucun projet n'est éligible pour importer une nomenclature. 
                Les projets doivent avoir le jalon "Saisie de la nomenclature" en cours.
              </Alert>
            )}
            <input
              type="file"
              accept=".xlsx,.xls"
              onChange={(e) => setExcelFile(e.target.files[0])}
              style={{ marginTop: '16px' }}
            />
            <Alert severity="info" sx={{ mt: 2 }}>
              Format Excel attendu: Référence | Désignation | Quantité | Unité | Prix unitaire | Fournisseur prévu | Spécifications
            </Alert>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setUploadDialogOpen(false)}>Annuler</Button>
            <Button 
              onClick={handleUploadExcel} 
              variant="contained" 
              disabled={!selectedProjectForUpload || !excelFile || eligibleProjectsForCreation.length === 0}
              startIcon={<Upload />}
            >
              Importer
            </Button>
          </DialogActions>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onClose={handleDeleteCancel}>
          <DialogTitle>Confirmer la suppression</DialogTitle>
          <DialogContent>
            <Typography>
              Êtes-vous sûr de vouloir supprimer l'article{' '}
              <strong>{nomenclatureToDelete?.reference}</strong> ?
            </Typography>
            <Alert severity="warning" sx={{ mt: 2 }}>
              {nomenclatureToDelete?.bonCommandeId 
                ? 'Impossible de supprimer cet article car il est lié à un bon de commande.'
                : 'Cette action est irréversible.'}
            </Alert>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleDeleteCancel}>Annuler</Button>
            <Button 
              onClick={handleDeleteConfirm} 
              color="error" 
              variant="contained"
              disabled={nomenclatureToDelete?.bonCommandeId}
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

export default Nomenclatures;