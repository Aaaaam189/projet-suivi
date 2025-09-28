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
  Refresh,
  LocalShipping,
  CheckCircle,
  Warning,
  Inventory,
  CalendarToday,
  Assignment,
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
  bonCommandeId: Yup.number().required('Bon de commande requis'),
  numeroBonLivraison: Yup.string(),
  lignes: Yup.array().of(
    Yup.object({
      ligneBonCommandeId: Yup.number().required('Ligne de commande requise'),
      quantiteRecue: Yup.number().min(0, 'Quantité positive').required('Quantité reçue requise'),
      quantiteConforme: Yup.number().min(0, 'Quantité positive'),
    })
  ).min(1, 'Au moins une ligne requise'),
});

const statutColors = {
  EN_COURS: 'warning',
  COMPLETE: 'success',
  PARTIELLE: 'info',
  AVEC_PROBLEME: 'error',
};

const statutLabels = {
  EN_COURS: 'En cours',
  COMPLETE: 'Complète',
  PARTIELLE: 'Partielle',
  AVEC_PROBLEME: 'Avec problème',
};

const statutLigneColors = {
  CONFORME: 'success',
  NON_CONFORME: 'error',
  PARTIELLE: 'warning',
};

function Receptions() {
  const { enqueueSnackbar } = useSnackbar();
  const [receptions, setReceptions] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [openDialog, setOpenDialog] = useState(false);
  const [editingReception, setEditingReception] = useState(null);
  const [viewDetails, setViewDetails] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [receptionsData, ordersData] = await Promise.all([
        dataService.getAllReceptions(),
        dataService.getAllPurchaseOrders(),
      ]);
      
      setReceptions(Array.isArray(receptionsData) ? receptionsData : []);
      // Filter only confirmed or partially delivered orders
      const availableOrders = Array.isArray(ordersData) 
        ? ordersData.filter(o => ['CONFIRMEE', 'EN_COURS', 'PARTIELLEMENT_RECU'].includes(o.statut))
        : [];
      setPurchaseOrders(availableOrders);
    } catch (error) {
      enqueueSnackbar('Erreur lors du chargement des données', { variant: 'error' });
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (values, { setSubmitting, resetForm }) => {
  try {
    const receptionData = {
      bonCommandeId: values.bonCommandeId,
      numeroBonLivraison: values.numeroBonLivraison || '',
      commentaires: values.commentaires || '',
      lignes: values.lignes.map(ligne => ({
        ligneBonCommandeId: ligne.ligneBonCommandeId,
        quantiteRecue: ligne.quantiteRecue,
        quantiteConforme: ligne.quantiteConforme || ligne.quantiteRecue,
        remarques: ligne.remarques || '',
        statut: ligne.quantiteRecue === ligne.quantiteConforme ? 'CONFORME' : 
                ligne.quantiteConforme === 0 ? 'NON_CONFORME' : 'PARTIELLE',
      })),
    };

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
    loadData(); // Reload data to refresh the purchase orders status
  } catch (error) {
    enqueueSnackbar('Erreur lors de l\'enregistrement', { variant: 'error' });
    console.error('Error saving reception:', error.response?.data || error);
  } finally {
    setSubmitting(false);
  }
};


  const handleDelete = async (id) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette réception?')) {
      try {
        await dataService.deleteReception(id);
        setReceptions(prev => prev.filter(r => r.id !== id));
        enqueueSnackbar('Réception supprimée', { variant: 'success' });
      } catch (error) {
        enqueueSnackbar('Erreur lors de la suppression', { variant: 'error' });
        console.error('Error deleting reception:', error);
      }
    }
  };

  const handleOpenDialog = (reception = null) => {
    setEditingReception(reception);
    if (reception) {
      const order = purchaseOrders.find(o => o.id === reception.bonCommandeId);
      setSelectedOrder(order);
    }
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingReception(null);
    setSelectedOrder(null);
  };

  const handleOrderSelect = (orderId) => {
    const order = purchaseOrders.find(o => o.id === parseInt(orderId));
    setSelectedOrder(order);
  };

  const filteredReceptions = receptions.filter(reception => {
    const matchesSearch = reception.numeroReception?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          reception.numeroBonCommande?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          reception.numeroBonLivraison?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = selectedStatus === 'all' || reception.statut === selectedStatus;
    
    return matchesSearch && matchesStatus;
  });

  const columns = [
    {
      field: 'numeroReception',
      headerName: 'N° Réception',
      width: 130,
    },
    {
      field: 'numeroBonCommande',
      headerName: 'N° Commande',
      width: 130,
    },
    {
      field: 'numeroBonLivraison',
      headerName: 'N° BL',
      width: 130,
    },
    {
      field: 'dateReception',
      headerName: 'Date réception',
      width: 130,
      renderCell: (params) => {
        if (!params.value) return '';
        return format(new Date(params.value), 'dd/MM/yyyy');
      },
    },
    {
      field: 'receptionneParNom',
      headerName: 'Réceptionné par',
      flex: 1,
      minWidth: 150,
    },
    {
      field: 'statut',
      headerName: 'Statut',
      width: 130,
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
      width: 120,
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
            Réceptions
          </Typography>
          <Box>
            <IconButton onClick={loadData} sx={{ mr: 1 }}>
              <Refresh />
            </IconButton>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={() => {
                console.log('Purchase orders available:', purchaseOrders);
                console.log('Purchase orders count:', purchaseOrders.length);
                handleOpenDialog();
              }}
              disabled={purchaseOrders.length === 0}  // This disables the button when no orders
              sx={{
                background: 'linear-gradient(45deg, #1976d2 30%, #42a5f5 90%)',
                boxShadow: '0 3px 5px 2px rgba(33, 150, 243, .3)',
              }}
            >
              Nouvelle réception
            </Button>
          </Box>
        </Box>

        {/* Filters */}
        <Paper sx={{ p: 2, mb: 3 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={6}>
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
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography color="text.secondary" gutterBottom>
                      Total
                    </Typography>
                    <Typography variant="h5">
                      {receptions.length}
                    </Typography>
                  </Box>
                  <Inventory color="primary" />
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
                      Complètes
                    </Typography>
                    <Typography variant="h5">
                      {receptions.filter(r => r.statut === 'COMPLETE').length}
                    </Typography>
                  </Box>
                  <CheckCircle color="success" />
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
                      Partielles
                    </Typography>
                    <Typography variant="h5">
                      {receptions.filter(r => r.statut === 'PARTIELLE').length}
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
                      Avec problème
                    </Typography>
                    <Typography variant="h5">
                      {receptions.filter(r => r.statut === 'AVEC_PROBLEME').length}
                    </Typography>
                  </Box>
                  <Warning color="error" />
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
              : purchaseOrders.length === 0
              ? 'Aucun bon de commande disponible pour réception.'
              : 'Aucune réception enregistrée. Cliquez sur "Nouvelle réception" pour commencer.'}
          </Alert>
        )}

        {/* Data Table */}
        <Paper sx={{ height: 600, width: '100%' }}>
          <DataGrid
            rows={filteredReceptions}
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
            {editingReception ? 'Modifier la réception' : 'Nouvelle réception'}
          </DialogTitle>
          <Formik
            initialValues={{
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
                    <Grid item xs={12} sm={6}>
                      <FormControl fullWidth>
                        <InputLabel>Bon de commande *</InputLabel>
                        <Select
                          name="bonCommandeId"
                          value={values.bonCommandeId}
                          onChange={(e) => {
                            handleChange(e);
                            handleOrderSelect(e.target.value);
                            // Initialize lines based on the selected order
                            if (!editingReception) {
                              const order = purchaseOrders.find(o => o.id === parseInt(e.target.value));
                              if (order && order.lignes) {
                                setFieldValue('lignes', order.lignes.map(ligne => ({
                                  ligneBonCommandeId: ligne.id,
                                  designation: ligne.designation,
                                  quantiteCommandee: ligne.quantite,
                                  quantiteRecue: 0,
                                  quantiteConforme: 0,
                                  remarques: '',
                                })));
                              }
                            }
                          }}
                          onBlur={handleBlur}
                          label="Bon de commande *"
                          error={touched.bonCommandeId && Boolean(errors.bonCommandeId)}
                          disabled={!!editingReception}
                        >
                          {purchaseOrders.map(order => (
                            <MenuItem key={order.id} value={order.id}>
                              {order.numeroBon} - {order.fournisseurNom}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        name="numeroBonLivraison"
                        label="N° Bon de livraison"
                        value={values.numeroBonLivraison}
                        onChange={handleChange}
                        onBlur={handleBlur}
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
                      />
                    </Grid>
                    
                    {/* Lignes de réception */}
                    {values.lignes.length > 0 && (
                      <Grid item xs={12}>
                        <Typography variant="h6" gutterBottom>
                          Lignes de réception
                        </Typography>
                        
                        <TableContainer component={Paper}>
                          <Table size="small">
                            <TableHead>
                              <TableRow>
                                <TableCell>Désignation</TableCell>
                                <TableCell align="center">Qté commandée</TableCell>
                                <TableCell align="center">Qté reçue *</TableCell>
                                <TableCell align="center">Qté conforme</TableCell>
                                <TableCell>Remarques</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {values.lignes.map((ligne, index) => (
                                <TableRow key={index}>
                                  <TableCell>{ligne.designation}</TableCell>
                                  <TableCell align="center">{ligne.quantiteCommandee}</TableCell>
                                  <TableCell align="center">
                                    <TextField
                                      size="small"
                                      type="number"
                                      name={`lignes.${index}.quantiteRecue`}
                                      value={ligne.quantiteRecue}
                                      onChange={(e) => {
                                        handleChange(e);
                                        // Auto-fill quantiteConforme if not set
                                        const newValue = parseInt(e.target.value) || 0;
                                        if (!ligne.quantiteConforme || ligne.quantiteConforme === ligne.quantiteRecue) {
                                          setFieldValue(`lignes.${index}.quantiteConforme`, newValue);
                                        }
                                      }}
                                      required
                                      sx={{ width: 80 }}
                                      inputProps={{ min: 0, max: ligne.quantiteCommandee }}
                                    />
                                  </TableCell>
                                  <TableCell align="center">
                                    <TextField
                                      size="small"
                                      type="number"
                                      name={`lignes.${index}.quantiteConforme`}
                                      value={ligne.quantiteConforme}
                                      onChange={handleChange}
                                      sx={{ width: 80 }}
                                      inputProps={{ min: 0, max: ligne.quantiteRecue }}
                                    />
                                  </TableCell>
                                  <TableCell>
                                    <TextField
                                      size="small"
                                      name={`lignes.${index}.remarques`}
                                      value={ligne.remarques}
                                      onChange={handleChange}
                                      placeholder="Optionnel"
                                      fullWidth
                                    />
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </TableContainer>
                      </Grid>
                    )}
                    
                    {values.bonCommandeId && values.lignes.length === 0 && (
                      <Grid item xs={12}>
                        <Alert severity="warning">
                          Aucune ligne de commande disponible pour ce bon de commande.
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
                    disabled={isSubmitting || values.lignes.length === 0}
                  >
                    {editingReception ? 'Modifier' : 'Créer'}
                  </Button>
                </DialogActions>
              </Form>
            )}
          </Formik>
        </Dialog>

        {/* View Details Dialog */}
        <Dialog open={!!viewDetails} onClose={() => setViewDetails(null)} maxWidth="md" fullWidth>
          <DialogTitle>
            Détails de la réception {viewDetails?.numeroReception}
          </DialogTitle>
          <DialogContent>
            {viewDetails && (
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">N° Bon de commande</Typography>
                  <Typography>{viewDetails.numeroBonCommande}</Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">N° Bon de livraison</Typography>
                  <Typography>{viewDetails.numeroBonLivraison || '-'}</Typography>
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
                <Grid item xs={12}>
                  <Typography variant="subtitle2" color="text.secondary">Statut</Typography>
                  <Chip
                    label={statutLabels[viewDetails.statut] || viewDetails.statut}
                    color={statutColors[viewDetails.statut] || 'default'}
                  />
                </Grid>
                {viewDetails.commentaires && (
                  <Grid item xs={12}>
                    <Typography variant="subtitle2" color="text.secondary">Commentaires</Typography>
                    <Typography>{viewDetails.commentaires}</Typography>
                  </Grid>
                )}
                <Grid item xs={12}>
                  <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                    Lignes de réception
                  </Typography>
                  {viewDetails.lignes && viewDetails.lignes.length > 0 ? (
                    <TableContainer component={Paper}>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Article</TableCell>
                            <TableCell align="center">Qté reçue</TableCell>
                            <TableCell align="center">Qté conforme</TableCell>
                            <TableCell align="center">Statut</TableCell>
                            <TableCell>Remarques</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {viewDetails.lignes.map((ligne, index) => (
                            <TableRow key={index}>
                              <TableCell>Ligne {index + 1}</TableCell>
                              <TableCell align="center">{ligne.quantiteRecue}</TableCell>
                              <TableCell align="center">{ligne.quantiteConforme}</TableCell>
                              <TableCell align="center">
                                <Chip
                                  label={ligne.statut}
                                  color={statutLigneColors[ligne.statut] || 'default'}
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
      </motion.div>
    </Container>
  );
}

export default Receptions;