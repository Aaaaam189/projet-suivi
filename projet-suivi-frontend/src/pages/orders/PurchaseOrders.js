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
  PictureAsPdf,
  Refresh,
  Receipt,
  Euro,
  CalendarToday,
  LocalShipping,
  Description,
  AddCircle,
  RemoveCircle,
  Visibility,
  MoreVert,
  CheckCircle,
  Send,
  Cancel,
  Warning,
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
  fournisseurId: Yup.number().required('Fournisseur requis'),
  dateCommande: Yup.date().required('Date de commande requise'),
  dateLivraisonPrevue: Yup.date().min(
    Yup.ref('dateCommande'),
    'La date de livraison doit être après la date de commande'
  ),
  notes: Yup.string(),
  lignes: Yup.array().of(
    Yup.object({
      designation: Yup.string().required('Désignation requise'),
      quantite: Yup.number().min(1, 'Quantité minimum 1').required('Quantité requise'),
      prixUnitaire: Yup.number().min(0.01, 'Prix unitaire positif').required('Prix requis'),
      unite: Yup.string().required('Unité requise'),
    })
  ).min(1, 'Au moins une ligne requise'),
});

// Updated status mapping to match your backend
const statutColors = {
  BROUILLON: 'default',
  VALIDE: 'primary',
  ENVOYE: 'info',
  PARTIELLEMENT_RECU: 'warning',
  RECU: 'success',
  ANNULE: 'error',
};

const statutLabels = {
  BROUILLON: 'Brouillon',
  VALIDE: 'Validé',
  ENVOYE: 'Envoyé',
  PARTIELLEMENT_RECU: 'Partiellement reçu',
  RECU: 'Reçu',
  ANNULE: 'Annulé',
};

// Status progression for stepper
const statusSteps = ['BROUILLON', 'VALIDE', 'ENVOYE', 'RECU'];

function PurchaseOrders() {
  const { enqueueSnackbar } = useSnackbar();
  const [orders, setOrders] = useState([]);
  const [projects, setProjects] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProject, setSelectedProject] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [openDialog, setOpenDialog] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [viewDetails, setViewDetails] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState(null);
  const [statusMenuAnchor, setStatusMenuAnchor] = useState(null);
  const [selectedOrderForStatus, setSelectedOrderForStatus] = useState(null);
  const [eligibleProjects, setEligibleProjects] = useState([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ordersData, projectsData, suppliersData] = await Promise.all([
        dataService.getAllPurchaseOrders(),
        dataService.getAllProjects(),
        dataService.getAllSuppliers(),
      ]);
      
      setOrders(Array.isArray(ordersData) ? ordersData : []);
      setProjects(Array.isArray(projectsData) ? projectsData : []);
      setSuppliers(Array.isArray(suppliersData) ? suppliersData : []);

      // Load project milestones to determine eligible projects
      const projectsWithMilestones = await loadProjectsWithMilestones(projectsData);
      setEligibleProjects(projectsWithMilestones);
    } catch (error) {
      enqueueSnackbar('Erreur lors du chargement des données', { variant: 'error' });
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadProjectsWithMilestones = async (projectsData) => {
    const projectsWithMilestones = [];
    
    for (const project of projectsData) {
      try {
        const milestones = await dataService.getProjectMilestones(project.id);
        const bonCommandeMilestone = milestones.find(m => m.type === 'SAISIE_BONS_COMMANDE');
        
        // A project is eligible if it has a SAISIE_BONS_COMMANDE milestone that is EN_COURS
        if (bonCommandeMilestone) {
          projectsWithMilestones.push({
            ...project,
            bonCommandeMilestone,
            isEligible: bonCommandeMilestone.statut === 'EN_COURS'
          });
        } else {
          // If no SAISIE_BONS_COMMANDE milestone found, project is not eligible
          projectsWithMilestones.push({
            ...project,
            isEligible: false
          });
        }
      } catch (error) {
        console.error(`Error loading milestones for project ${project.id}:`, error);
        // If we can't load milestones, assume project is not eligible
        projectsWithMilestones.push({
          ...project,
          isEligible: false
        });
      }
    }
    
    return projectsWithMilestones;
  };

  const handleSubmit = async (values, { setSubmitting, resetForm }) => {
    try {
      const orderData = {
        projetId: parseInt(values.projetId),
        fournisseurId: parseInt(values.fournisseurId),
        dateCommande: values.dateCommande,
        dateLivraisonPrevue: values.dateLivraisonPrevue || null,
        notes: values.notes,
        lignes: values.lignes.map(ligne => ({
          designation: ligne.designation,
          quantite: parseInt(ligne.quantite),
          prixUnitaire: parseFloat(ligne.prixUnitaire),
          unite: ligne.unite,
          reference: ligne.reference || '',
        })),
      };

      if (editingOrder) {
        const updatedOrder = await dataService.updatePurchaseOrder(editingOrder.id, orderData);
        setOrders(prev => prev.map(o => 
          o.id === editingOrder.id ? updatedOrder : o
        ));
        enqueueSnackbar('Bon de commande modifié avec succès', { variant: 'success' });
      } else {
        const newOrder = await dataService.createPurchaseOrder(orderData);
        setOrders(prev => [...prev, newOrder]);
        enqueueSnackbar('Bon de commande créé avec succès', { variant: 'success' });
      }
      
      handleCloseDialog();
      resetForm();
    } catch (error) {
      console.error('Error saving order:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Erreur lors de l\'enregistrement';
      enqueueSnackbar(errorMessage, { variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClick = (order) => {
    setOrderToDelete(order);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!orderToDelete) return;
    
    try {
      await dataService.deletePurchaseOrder(orderToDelete.id);
      setOrders(prev => prev.filter(o => o.id !== orderToDelete.id));
      enqueueSnackbar('Bon de commande supprimé avec succès', { variant: 'success' });
    } catch (error) {
      console.error('Error deleting order:', error);
      const errorMessage = error.response?.data?.message || 'Erreur lors de la suppression';
      enqueueSnackbar(errorMessage, { variant: 'error' });
    } finally {
      setDeleteDialogOpen(false);
      setOrderToDelete(null);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setOrderToDelete(null);
  };

  const handleStatusMenuOpen = (event, order) => {
    setStatusMenuAnchor(event.currentTarget);
    setSelectedOrderForStatus(order);
  };

  const handleStatusMenuClose = () => {
    setStatusMenuAnchor(null);
    setSelectedOrderForStatus(null);
  };

  const handleStatusUpdate = async (newStatus) => {
    if (!selectedOrderForStatus) return;

    try {
      const updatedOrder = await dataService.updatePurchaseOrderStatus(selectedOrderForStatus.id, newStatus);
      setOrders(prev => prev.map(o => 
        o.id === selectedOrderForStatus.id ? updatedOrder : o
      ));
      enqueueSnackbar(`Statut mis à jour: ${statutLabels[newStatus]}`, { variant: 'success' });
    } catch (error) {
      console.error('Error updating status:', error);
      const errorMessage = error.response?.data?.message || 'Erreur lors de la mise à jour du statut';
      enqueueSnackbar(errorMessage, { variant: 'error' });
    } finally {
      handleStatusMenuClose();
    }
  };

  const handleOpenDialog = (order = null) => {
    setEditingOrder(order);
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingOrder(null);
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

  const getEligibleProjectsForCreation = () => {
    return eligibleProjects.filter(project => project.isEligible);
  };

  const filteredOrders = orders.filter(order => {
    const matchesSearch = order.numeroBon?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          order.fournisseurNom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          order.projetReference?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesProject = selectedProject === 'all' || order.projetId === parseInt(selectedProject);
    const matchesStatus = selectedStatus === 'all' || order.statut === selectedStatus;
    
    return matchesSearch && matchesProject && matchesStatus;
  });

  const columns = [
    {
      field: 'numeroBon',
      headerName: 'N° Bon',
      width: 150,
    },
    {
      field: 'projetReference',
      headerName: 'Projet',
      width: 150,
    },
    {
      field: 'fournisseurNom',
      headerName: 'Fournisseur',
      flex: 1,
      minWidth: 200,
    },
    {
      field: 'dateCommande',
      headerName: 'Date commande',
      width: 130,
      renderCell: (params) => {
        if (!params.value) return '';
        return format(new Date(params.value), 'dd/MM/yyyy');
      },
    },
    {
      field: 'dateLivraisonPrevue',
      headerName: 'Livraison prévue',
      width: 130,
      renderCell: (params) => {
        if (!params.value) return '-';
        return format(new Date(params.value), 'dd/MM/yyyy');
      },
    },
    {
      field: 'montantTotal',
      headerName: 'Montant',
      width: 120,
      align: 'right',
      renderCell: (params) => formatCurrency(params.value),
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
          <Tooltip title="Modifier">
            <IconButton size="small" onClick={() => handleOpenDialog(params.row)}>
              <Edit fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Changer statut">
            <IconButton 
              size="small" 
              onClick={(e) => handleStatusMenuOpen(e, params.row)}
            >
              <MoreVert fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Supprimer">
            <IconButton 
              size="small" 
              onClick={() => handleDeleteClick(params.row)}
              color="error"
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
            Bons de commande ({filteredOrders.length})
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
              sx={{
                background: 'linear-gradient(45deg, #1976d2 30%, #42a5f5 90%)',
                boxShadow: '0 3px 5px 2px rgba(33, 150, 243, .3)',
              }}
            >
              Nouveau bon de commande
            </Button>
          </Box>
        </Box>

        {/* Filters */}
        <Paper sx={{ p: 2, mb: 3 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                variant="outlined"
                placeholder="Rechercher par numéro, fournisseur ou projet..."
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
                  {projects.map(project => (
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
                      {orders.length}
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
                      Brouillon
                    </Typography>
                    <Typography variant="h6">
                      {orders.filter(o => o.statut === 'BROUILLON').length}
                    </Typography>
                  </Box>
                  <Description color="action" />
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
                      Envoyés
                    </Typography>
                    <Typography variant="h6">
                      {orders.filter(o => o.statut === 'ENVOYE').length}
                    </Typography>
                  </Box>
                  <Send color="info" />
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
                      Reçus
                    </Typography>
                    <Typography variant="h6">
                      {orders.filter(o => o.statut === 'RECU').length}
                    </Typography>
                  </Box>
                  <LocalShipping color="success" />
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
                      Montant total
                    </Typography>
                    <Typography variant="h6">
                      {formatCurrency(orders.reduce((sum, o) => sum + (o.montantTotal || 0), 0))}
                    </Typography>
                  </Box>
                  <Euro color="warning" />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* No Data Alert */}
        {filteredOrders.length === 0 && (
          <Alert severity="info" sx={{ mb: 3 }}>
            {searchTerm || selectedProject !== 'all' || selectedStatus !== 'all'
              ? 'Aucun bon de commande trouvé avec ces critères.' 
              : 'Aucun bon de commande enregistré. Cliquez sur "Nouveau bon de commande" pour commencer.'}
          </Alert>
        )}

        {/* Data Table */}
        <Paper sx={{ height: 600, width: '100%' }}>
          <DataGrid
            rows={filteredOrders}
            columns={columns}
            pageSize={10}
            rowsPerPageOptions={[10, 25, 50]}
            checkboxSelection={false}
            disableSelectionOnClick
          />
        </Paper>

        {/* Add/Edit Dialog */}
        <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="md" fullWidth>
          <DialogTitle>
            {editingOrder ? 'Modifier le bon de commande' : 'Nouveau bon de commande'}
          </DialogTitle>
          <Formik
            initialValues={{
              projetId: editingOrder?.projetId || '',
              fournisseurId: editingOrder?.fournisseurId || '',
              dateCommande: editingOrder?.dateCommande || new Date().toISOString().split('T')[0],
              dateLivraisonPrevue: editingOrder?.dateLivraisonPrevue || '',
              notes: editingOrder?.notes || '',
              lignes: editingOrder?.lignes?.length > 0 ? editingOrder.lignes : [{
                reference: '',
                designation: '',
                quantite: 1,
                unite: 'pcs',
                prixUnitaire: 0,
              }],
            }}
            validationSchema={validationSchema}
            onSubmit={handleSubmit}
            enableReinitialize
          >
            {({ values, errors, touched, handleChange, handleBlur, isSubmitting, setFieldValue }) => (
              <Form>
                <DialogContent>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <FormControl fullWidth error={touched.projetId && Boolean(errors.projetId)}>
                        <InputLabel>Projet *</InputLabel>
                        <Select
                          name="projetId"
                          value={values.projetId}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          label="Projet *"
                          disabled={!!editingOrder} // Can't change project when editing
                        >
                          {!editingOrder && eligibleProjectsForCreation.length === 0 && (
                            <MenuItem disabled>
                              Aucun projet éligible
                            </MenuItem>
                          )}
                          {!editingOrder ? (
                            // For new orders, only show eligible projects
                            eligibleProjectsForCreation.map(project => (
                              <MenuItem key={project.id} value={project.id}>
                                <Box>
                                  <Typography>{project.nom || project.referenceProjet || `Projet ${project.id}`}</Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    Jalon: {project.bonCommandeMilestone?.statut || 'Non défini'}
                                  </Typography>
                                </Box>
                              </MenuItem>
                            ))
                          ) : (
                            // For editing, show the current project
                            projects.filter(p => p.id === values.projetId).map(project => (
                              <MenuItem key={project.id} value={project.id}>
                                {project.nom || project.referenceProjet || `Projet ${project.id}`}
                              </MenuItem>
                            ))
                          )}
                        </Select>
                        {!editingOrder && eligibleProjectsForCreation.length === 0 && (
                          <Alert severity="warning" sx={{ mt: 1 }}>
                            Aucun projet n'est éligible pour créer un bon de commande. 
                            Vérifiez que les projets ont le jalon "Saisie des bons de commande" en cours (EN_COURS).
                          </Alert>
                        )}
                        {touched.projetId && errors.projetId && (
                          <Typography variant="caption" color="error" sx={{ ml: 2 }}>
                            {errors.projetId}
                          </Typography>
                        )}
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <FormControl fullWidth error={touched.fournisseurId && Boolean(errors.fournisseurId)}>
                        <InputLabel>Fournisseur *</InputLabel>
                        <Select
                          name="fournisseurId"
                          value={values.fournisseurId}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          label="Fournisseur *"
                        >
                          {suppliers.map(supplier => (
                            <MenuItem key={supplier.id} value={supplier.id}>
                              {supplier.nom}
                            </MenuItem>
                          ))}
                        </Select>
                        {touched.fournisseurId && errors.fournisseurId && (
                          <Typography variant="caption" color="error" sx={{ ml: 2 }}>
                            {errors.fournisseurId}
                          </Typography>
                        )}
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        type="date"
                        name="dateCommande"
                        label="Date de commande *"
                        value={values.dateCommande}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.dateCommande && Boolean(errors.dateCommande)}
                        helperText={touched.dateCommande && errors.dateCommande}
                        InputLabelProps={{ shrink: true }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        type="date"
                        name="dateLivraisonPrevue"
                        label="Date de livraison prévue"
                        value={values.dateLivraisonPrevue}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.dateLivraisonPrevue && Boolean(errors.dateLivraisonPrevue)}
                        helperText={touched.dateLivraisonPrevue && errors.dateLivraisonPrevue}
                        InputLabelProps={{ shrink: true }}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        name="notes"
                        label="Notes"
                        multiline
                        rows={2}
                        value={values.notes}
                        onChange={handleChange}
                        onBlur={handleBlur}
                      />
                    </Grid>
                    
                    {/* Lignes de commande */}
                    <Grid item xs={12}>
                      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                        <Typography variant="h6">Lignes de commande *</Typography>
                        <Button
                          startIcon={<AddCircle />}
                          onClick={() => setFieldValue('lignes', [...values.lignes, {
                            reference: '',
                            designation: '',
                            quantite: 1,
                            unite: 'pcs',
                            prixUnitaire: 0,
                          }])}
                        >
                          Ajouter une ligne
                        </Button>
                      </Box>
                      
                      {errors.lignes && typeof errors.lignes === 'string' && (
                        <Alert severity="error" sx={{ mb: 2 }}>
                          {errors.lignes}
                        </Alert>
                      )}
                      
                      <FieldArray name="lignes">
                        {({ remove }) => (
                          <TableContainer component={Paper} variant="outlined">
                            <Table size="small">
                              <TableHead>
                                <TableRow>
                                  <TableCell>Référence</TableCell>
                                  <TableCell>Désignation *</TableCell>
                                  <TableCell align="center">Quantité *</TableCell>
                                  <TableCell align="center">Unité *</TableCell>
                                  <TableCell align="right">Prix unitaire *</TableCell>
                                  <TableCell align="right">Total</TableCell>
                                  <TableCell width={60}></TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {values.lignes.map((ligne, index) => {
                                  const ligneError = errors.lignes?.[index];
                                  const ligneTouched = touched.lignes?.[index];
                                  
                                  return (
                                    <TableRow key={index}>
                                      <TableCell>
                                        <TextField
                                          size="small"
                                          name={`lignes.${index}.reference`}
                                          value={ligne.reference}
                                          onChange={handleChange}
                                          onBlur={handleBlur}
                                          fullWidth
                                        />
                                      </TableCell>
                                      <TableCell>
                                        <TextField
                                          size="small"
                                          name={`lignes.${index}.designation`}
                                          value={ligne.designation}
                                          onChange={handleChange}
                                          onBlur={handleBlur}
                                          error={ligneTouched?.designation && Boolean(ligneError?.designation)}
                                          helperText={ligneTouched?.designation && ligneError?.designation}
                                          fullWidth
                                        />
                                      </TableCell>
                                      <TableCell>
                                        <TextField
                                          size="small"
                                          type="number"
                                          name={`lignes.${index}.quantite`}
                                          value={ligne.quantite}
                                          onChange={handleChange}
                                          onBlur={handleBlur}
                                          error={ligneTouched?.quantite && Boolean(ligneError?.quantite)}
                                          helperText={ligneTouched?.quantite && ligneError?.quantite}
                                          sx={{ width: 80 }}
                                        />
                                      </TableCell>
                                      <TableCell>
                                        <TextField
                                          size="small"
                                          name={`lignes.${index}.unite`}
                                          value={ligne.unite}
                                          onChange={handleChange}
                                          onBlur={handleBlur}
                                          error={ligneTouched?.unite && Boolean(ligneError?.unite)}
                                          helperText={ligneTouched?.unite && ligneError?.unite}
                                          sx={{ width: 80 }}
                                        />
                                      </TableCell>
                                      <TableCell>
                                        <TextField
                                          size="small"
                                          type="number"
                                          name={`lignes.${index}.prixUnitaire`}
                                          value={ligne.prixUnitaire}
                                          onChange={handleChange}
                                          onBlur={handleBlur}
                                          error={ligneTouched?.prixUnitaire && Boolean(ligneError?.prixUnitaire)}
                                          helperText={ligneTouched?.prixUnitaire && ligneError?.prixUnitaire}
                                          sx={{ width: 100 }}
                                          inputProps={{ step: "0.01" }}
                                        />
                                      </TableCell>
                                      <TableCell align="right">
                                        {formatCurrency(ligne.quantite * ligne.prixUnitaire)}
                                      </TableCell>
                                      <TableCell>
                                        {values.lignes.length > 1 && (
                                          <IconButton
                                            size="small"
                                            onClick={() => remove(index)}
                                            color="error"
                                          >
                                            <RemoveCircle />
                                          </IconButton>
                                        )}
                                      </TableCell>
                                    </TableRow>
                                  );
                                })}
                              </TableBody>
                            </Table>
                          </TableContainer>
                        )}
                      </FieldArray>
                      
                      <Box display="flex" justifyContent="flex-end" mt={2}>
                        <Typography variant="h6">
                          Total: {formatCurrency(
                            values.lignes.reduce((sum, ligne) => 
                              sum + (ligne.quantite * ligne.prixUnitaire), 0
                            )
                          )}
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>
                </DialogContent>
                <DialogActions>
                  <Button onClick={handleCloseDialog}>Annuler</Button>
                  <Button 
                    type="submit" 
                    variant="contained" 
                    disabled={isSubmitting || (!editingOrder && eligibleProjectsForCreation.length === 0)}
                  >
                    {isSubmitting ? 'Enregistrement...' : (editingOrder ? 'Modifier' : 'Créer')}
                  </Button>
                </DialogActions>
              </Form>
            )}
          </Formik>
        </Dialog>

        {/* View Details Dialog */}
        <Dialog open={!!viewDetails} onClose={() => setViewDetails(null)} maxWidth="md" fullWidth>
          <DialogTitle>
            Détails du bon de commande {viewDetails?.numeroBon}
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
                  <Typography variant="subtitle2" color="text.secondary">Projet</Typography>
                  <Typography variant="body1" fontWeight="medium">
                    {viewDetails.projetReference}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">Fournisseur</Typography>
                  <Typography variant="body1" fontWeight="medium">
                    {viewDetails.fournisseurNom}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">Date de commande</Typography>
                  <Typography>
                    {viewDetails.dateCommande && format(new Date(viewDetails.dateCommande), 'dd MMMM yyyy', { locale: fr })}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">Livraison prévue</Typography>
                  <Typography>
                    {viewDetails.dateLivraisonPrevue 
                      ? format(new Date(viewDetails.dateLivraisonPrevue), 'dd MMMM yyyy', { locale: fr })
                      : '-'}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">Statut</Typography>
                  <Chip
                    label={statutLabels[viewDetails.statut] || viewDetails.statut}
                    color={statutColors[viewDetails.statut] || 'default'}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">Montant total</Typography>
                  <Typography variant="h6" color="primary">
                    {formatCurrency(viewDetails.montantTotal)}
                  </Typography>
                </Grid>
                {viewDetails.creeParNom && (
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="text.secondary">Créé par</Typography>
                    <Typography>{viewDetails.creeParNom}</Typography>
                  </Grid>
                )}
                {viewDetails.notes && (
                  <Grid item xs={12}>
                    <Typography variant="subtitle2" color="text.secondary">Notes</Typography>
                    <Typography sx={{ whiteSpace: 'pre-wrap' }}>{viewDetails.notes}</Typography>
                  </Grid>
                )}
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                    Lignes de commande
                  </Typography>
                  {viewDetails.lignes && viewDetails.lignes.length > 0 ? (
                    <TableContainer component={Paper} variant="outlined">
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Référence</TableCell>
                            <TableCell>Désignation</TableCell>
                            <TableCell align="right">Quantité</TableCell>
                            <TableCell align="right">Unité</TableCell>
                            <TableCell align="right">Prix unitaire</TableCell>
                            <TableCell align="right">Total</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {viewDetails.lignes.map((ligne, index) => (
                            <TableRow key={index}>
                              <TableCell>{ligne.reference || '-'}</TableCell>
                              <TableCell>{ligne.designation}</TableCell>
                              <TableCell align="right">{ligne.quantite}</TableCell>
                              <TableCell align="right">{ligne.unite}</TableCell>
                              <TableCell align="right">{formatCurrency(ligne.prixUnitaire)}</TableCell>
                              <TableCell align="right">{formatCurrency(ligne.montantLigne)}</TableCell>
                            </TableRow>
                          ))}
                          <TableRow>
                            <TableCell colSpan={5} align="right">
                              <strong>Total</strong>
                            </TableCell>
                            <TableCell align="right">
                              <strong>{formatCurrency(viewDetails.montantTotal)}</strong>
                            </TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </TableContainer>
                  ) : (
                    <Typography color="text.secondary">Aucune ligne de commande</Typography>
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
          {selectedOrderForStatus && (
            <>
              <MenuItem onClick={() => handleStatusUpdate('VALIDE')}>
                <Box display="flex" alignItems="center" gap={1}>
                  <CheckCircle color="primary" />
                  <span>Valider</span>
                </Box>
              </MenuItem>
              <MenuItem onClick={() => handleStatusUpdate('ENVOYE')}>
                <Box display="flex" alignItems="center" gap={1}>
                  <Send color="info" />
                  <span>Marquer comme envoyé</span>
                </Box>
              </MenuItem>
              <MenuItem onClick={() => handleStatusUpdate('RECU')}>
                <Box display="flex" alignItems="center" gap={1}>
                  <CheckCircle color="success" />
                  <span>Marquer comme reçu</span>
                </Box>
              </MenuItem>
              <MenuItem onClick={() => handleStatusUpdate('ANNULE')}>
                <Box display="flex" alignItems="center" gap={1}>
                  <Cancel color="error" />
                  <span>Annuler</span>
                </Box>
              </MenuItem>
            </>
          )}
        </Menu>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onClose={handleDeleteCancel}>
          <DialogTitle>Confirmer la suppression</DialogTitle>
          <DialogContent>
            <Typography>
              Êtes-vous sûr de vouloir supprimer le bon de commande{' '}
              <strong>{orderToDelete?.numeroBon}</strong> ?
            </Typography>
            <Alert severity="warning" sx={{ mt: 2 }}>
              Cette action est irréversible. Toutes les informations du bon de commande seront définitivement supprimées.
              Les nomenclatures associées seront dissociées de ce bon de commande.
            </Alert>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleDeleteCancel}>Annuler</Button>
            <Button 
              onClick={handleDeleteConfirm} 
              color="error" 
              variant="contained"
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

export default PurchaseOrders;