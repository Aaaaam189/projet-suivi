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
  dateLivraisonPrevue: Yup.date(),
  lignes: Yup.array().of(
    Yup.object({
      designation: Yup.string().required('Désignation requise'),
      quantite: Yup.number().min(1, 'Quantité minimum 1').required('Quantité requise'),
      prixUnitaire: Yup.number().min(0, 'Prix unitaire positif').required('Prix requis'),
    })
  ).min(1, 'Au moins une ligne requise'),
});

const statutColors = {
  BROUILLON: 'default',
  EN_ATTENTE: 'warning',
  CONFIRMEE: 'info',
  EN_COURS: 'primary',
  LIVREE_PARTIELLEMENT: 'warning',
  LIVREE: 'success',
  ANNULEE: 'error',
};

const statutLabels = {
  BROUILLON: 'Brouillon',
  EN_ATTENTE: 'En attente',
  CONFIRMEE: 'Confirmée',
  EN_COURS: 'En cours',
  LIVREE_PARTIELLEMENT: 'Livrée partiellement',
  LIVREE: 'Livrée',
  ANNULEE: 'Annulée',
};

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
    } catch (error) {
      enqueueSnackbar('Erreur lors du chargement des données', { variant: 'error' });
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (values, { setSubmitting, resetForm }) => {
    try {
      // Calculate total amount
      const montantTotal = values.lignes.reduce((sum, ligne) => 
        sum + (ligne.quantite * ligne.prixUnitaire), 0
      );

      const orderData = {
        ...values,
        montantTotal,
        lignes: values.lignes.map(ligne => ({
          ...ligne,
          montantLigne: ligne.quantite * ligne.prixUnitaire,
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
      enqueueSnackbar('Erreur lors de l\'enregistrement', { variant: 'error' });
      console.error('Error saving order:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce bon de commande?')) {
      try {
        await dataService.deletePurchaseOrder(id);
        setOrders(prev => prev.filter(o => o.id !== id));
        enqueueSnackbar('Bon de commande supprimé', { variant: 'success' });
      } catch (error) {
        enqueueSnackbar('Erreur lors de la suppression', { variant: 'error' });
        console.error('Error deleting order:', error);
      }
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

  const filteredOrders = orders.filter(order => {
    const matchesSearch = order.numeroBon?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          order.fournisseurNom?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesProject = selectedProject === 'all' || order.projetId === parseInt(selectedProject);
    const matchesStatus = selectedStatus === 'all' || order.statut === selectedStatus;
    
    return matchesSearch && matchesProject && matchesStatus;
  });

  const columns = [
    {
      field: 'numeroBon',
      headerName: 'N° Bon',
      width: 130,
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
      width: 150,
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
          <IconButton size="small" onClick={() => setViewDetails(params.row)}>
            <Visibility fontSize="small" />
          </IconButton>
          <IconButton size="small" onClick={() => handleOpenDialog(params.row)}>
            <Edit fontSize="small" />
          </IconButton>
          <IconButton size="small" onClick={() => handleDelete(params.row.id)}>
            <Delete fontSize="small" />
          </IconButton>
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
            Bons de commande
          </Typography>
          <Box>
            <IconButton onClick={loadData} sx={{ mr: 1 }}>
              <Refresh />
            </IconButton>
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
                placeholder="Rechercher..."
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
                      {project.nom}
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
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography color="text.secondary" gutterBottom>
                      Total
                    </Typography>
                    <Typography variant="h5">
                      {orders.length}
                    </Typography>
                  </Box>
                  <Receipt color="primary" />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography color="text.secondary" gutterBottom>
                      En cours
                    </Typography>
                    <Typography variant="h5">
                      {orders.filter(o => o.statut === 'EN_COURS').length}
                    </Typography>
                  </Box>
                  <LocalShipping color="info" />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography color="text.secondary" gutterBottom>
                      Livrées
                    </Typography>
                    <Typography variant="h5">
                      {orders.filter(o => o.statut === 'LIVREE').length}
                    </Typography>
                  </Box>
                  <LocalShipping color="success" />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography color="text.secondary" gutterBottom>
                      Montant total
                    </Typography>
                    <Typography variant="h5">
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
            checkboxSelection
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
              lignes: editingOrder?.lignes || [{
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
                      <FormControl fullWidth>
                        <InputLabel>Projet *</InputLabel>
                        <Select
                          name="projetId"
                          value={values.projetId}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          label="Projet *"
                          error={touched.projetId && Boolean(errors.projetId)}
                        >
                          {projects.map(project => (
                            <MenuItem key={project.id} value={project.id}>
                              {project.nom}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <FormControl fullWidth>
                        <InputLabel>Fournisseur *</InputLabel>
                        <Select
                          name="fournisseurId"
                          value={values.fournisseurId}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          label="Fournisseur *"
                          error={touched.fournisseurId && Boolean(errors.fournisseurId)}
                        >
                          {suppliers.filter(s => s.actif).map(supplier => (
                            <MenuItem key={supplier.id} value={supplier.id}>
                              {supplier.nom}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        type="date"
                        name="dateCommande"
                        label="Date de commande"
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
                        <Typography variant="h6">Lignes de commande</Typography>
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
                      
                      <FieldArray name="lignes">
                        {({ remove }) => (
                          <TableContainer>
                            <Table size="small">
                              <TableHead>
                                <TableRow>
                                  <TableCell>Référence</TableCell>
                                  <TableCell>Désignation *</TableCell>
                                  <TableCell>Quantité *</TableCell>
                                  <TableCell>Unité</TableCell>
                                  <TableCell>Prix unitaire *</TableCell>
                                  <TableCell>Total</TableCell>
                                  <TableCell></TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {values.lignes.map((ligne, index) => (
                                  <TableRow key={index}>
                                    <TableCell>
                                      <TextField
                                        size="small"
                                        name={`lignes.${index}.reference`}
                                        value={ligne.reference}
                                        onChange={handleChange}
                                      />
                                    </TableCell>
                                    <TableCell>
                                      <TextField
                                        size="small"
                                        name={`lignes.${index}.designation`}
                                        value={ligne.designation}
                                        onChange={handleChange}
                                        required
                                      />
                                    </TableCell>
                                    <TableCell>
                                      <TextField
                                        size="small"
                                        type="number"
                                        name={`lignes.${index}.quantite`}
                                        value={ligne.quantite}
                                        onChange={handleChange}
                                        required
                                        sx={{ width: 80 }}
                                      />
                                    </TableCell>
                                    <TableCell>
                                      <TextField
                                        size="small"
                                        name={`lignes.${index}.unite`}
                                        value={ligne.unite}
                                        onChange={handleChange}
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
                                        required
                                        sx={{ width: 100 }}
                                      />
                                    </TableCell>
                                    <TableCell>
                                      {formatCurrency(ligne.quantite * ligne.prixUnitaire)}
                                    </TableCell>
                                    <TableCell>
                                      {values.lignes.length > 1 && (
                                        <IconButton
                                          size="small"
                                          onClick={() => remove(index)}
                                        >
                                          <RemoveCircle />
                                        </IconButton>
                                      )}
                                    </TableCell>
                                  </TableRow>
                                ))}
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
                  <Button type="submit" variant="contained" disabled={isSubmitting}>
                    {editingOrder ? 'Modifier' : 'Créer'}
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
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">Projet</Typography>
                  <Typography>{viewDetails.projetReference}</Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">Fournisseur</Typography>
                  <Typography>{viewDetails.fournisseurNom}</Typography>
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
                <Grid item xs={12}>
                  <Typography variant="subtitle2" color="text.secondary">Statut</Typography>
                  <Chip
                    label={statutLabels[viewDetails.statut] || viewDetails.statut}
                    color={statutColors[viewDetails.statut] || 'default'}
                  />
                </Grid>
                {viewDetails.notes && (
                  <Grid item xs={12}>
                    <Typography variant="subtitle2" color="text.secondary">Notes</Typography>
                    <Typography>{viewDetails.notes}</Typography>
                  </Grid>
                )}
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                    Lignes de commande
                  </Typography>
                  {viewDetails.lignes && viewDetails.lignes.length > 0 ? (
                    <TableContainer component={Paper}>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Référence</TableCell>
                            <TableCell>Désignation</TableCell>
                            <TableCell align="right">Quantité</TableCell>
                            <TableCell align="right">Prix unitaire</TableCell>
                            <TableCell align="right">Total</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {viewDetails.lignes.map((ligne, index) => (
                            <TableRow key={index}>
                              <TableCell>{ligne.reference || '-'}</TableCell>
                              <TableCell>{ligne.designation}</TableCell>
                              <TableCell align="right">{ligne.quantite} {ligne.unite}</TableCell>
                              <TableCell align="right">{formatCurrency(ligne.prixUnitaire)}</TableCell>
                              <TableCell align="right">{formatCurrency(ligne.montantLigne)}</TableCell>
                            </TableRow>
                          ))}
                          <TableRow>
                            <TableCell colSpan={4} align="right">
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
      </motion.div>
    </Container>
  );
}

export default PurchaseOrders;