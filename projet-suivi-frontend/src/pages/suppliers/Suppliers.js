import React, { useState, useEffect, useCallback } from 'react';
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
  Avatar,
  Card,
  CardContent,
  CardActions,
  CircularProgress,
  Alert,
  Tooltip,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import {
  Add,
  Search,
  Edit,
  Delete,
  Email,
  Phone,
  Person,
  Refresh,
  LocalShipping,
  Schedule,
  LocationOn,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useSnackbar } from 'notistack';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import dataService from '../../services/dataService';

const validationSchema = Yup.object({
  nom: Yup.string().required('Nom requis'),
  codeFournisseur: Yup.string().required('Code fournisseur requis'),
  email: Yup.string().email('Email invalide'),
  telephone: Yup.string(),
  adresse: Yup.string(),
  contactCommercial: Yup.string(),
  delaiLivraisonMoyen: Yup.number().min(0, 'Le délai doit être positif'),
});

function Suppliers() {
  const { enqueueSnackbar } = useSnackbar();
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [viewMode, setViewMode] = useState('grid');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [supplierToDelete, setSupplierToDelete] = useState(null);

  const loadSuppliers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await dataService.getAllSuppliers();
      const suppliersArray = Array.isArray(data) ? data : [];
      setSuppliers(suppliersArray);
    } catch (error) {
      enqueueSnackbar('Erreur lors du chargement des fournisseurs', { variant: 'error' });
      console.error('Error loading suppliers:', error);
      setSuppliers([]);
    } finally {
      setLoading(false);
    }
  }, [enqueueSnackbar]);

  useEffect(() => {
    loadSuppliers();
  }, [loadSuppliers]);

  const handleSubmit = async (values, { setSubmitting, resetForm }) => {
    try {
      if (editingSupplier) {
        const updatedSupplier = await dataService.updateSupplier(editingSupplier.id, values);
        setSuppliers(prev => prev.map(s => 
          s.id === editingSupplier.id ? updatedSupplier : s
        ));
        enqueueSnackbar('Fournisseur modifié avec succès', { variant: 'success' });
      } else {
        const newSupplier = await dataService.createSupplier(values);
        setSuppliers(prev => [...prev, newSupplier]);
        enqueueSnackbar('Fournisseur créé avec succès', { variant: 'success' });
      }
      
      handleCloseDialog();
      resetForm();
    } catch (error) {
      console.error('Error saving supplier:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Erreur lors de l\'enregistrement';
      enqueueSnackbar(errorMessage, { variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClick = (supplier) => {
    setSupplierToDelete(supplier);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!supplierToDelete) return;
    
    try {
      await dataService.deleteSupplier(supplierToDelete.id);
      setSuppliers(prev => prev.filter(s => s.id !== supplierToDelete.id));
      enqueueSnackbar('Fournisseur supprimé avec succès', { variant: 'success' });
    } catch (error) {
      console.error('Error deleting supplier:', error);
      const errorMessage = error.response?.data?.message || 'Erreur lors de la suppression';
      enqueueSnackbar(errorMessage, { variant: 'error' });
    } finally {
      setDeleteDialogOpen(false);
      setSupplierToDelete(null);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setSupplierToDelete(null);
  };

  const handleOpenDialog = (supplier = null) => {
    setEditingSupplier(supplier);
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingSupplier(null);
  };

  const filteredSuppliers = suppliers.filter(supplier =>
    supplier.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    supplier.codeFournisseur?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    supplier.contactCommercial?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const columns = [
    {
      field: 'codeFournisseur',
      headerName: 'Code',
      width: 120,
    },
    {
      field: 'nom',
      headerName: 'Nom',
      flex: 1,
      minWidth: 200,
    },
    {
      field: 'contactCommercial',
      headerName: 'Contact',
      width: 150,
    },
    {
      field: 'email',
      headerName: 'Email',
      width: 200,
    },
    {
      field: 'telephone',
      headerName: 'Téléphone',
      width: 150,
    },
    {
      field: 'delaiLivraisonMoyen',
      headerName: 'Délai (jours)',
      width: 120,
      align: 'center',
      renderCell: (params) => params.value ? `${params.value} j` : '-',
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 120,
      sortable: false,
      renderCell: (params) => (
        <Box>
          <Tooltip title="Modifier le fournisseur">
            <IconButton size="small" onClick={() => handleOpenDialog(params.row)}>
              <Edit fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title="Supprimer le fournisseur">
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
            Fournisseurs ({filteredSuppliers.length})
          </Typography>
          <Box>
            <Tooltip title="Actualiser la liste">
              <IconButton onClick={loadSuppliers} sx={{ mr: 1 }}>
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
              Nouveau fournisseur
            </Button>
          </Box>
        </Box>

        {/* Search Bar */}
        <Paper sx={{ p: 2, mb: 3 }}>
          <TextField
            fullWidth
            variant="outlined"
            placeholder="Rechercher un fournisseur..."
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
        </Paper>

        {/* View Toggle */}
        <Box display="flex" justifyContent="flex-end" mb={2}>
          <Button
            variant={viewMode === 'grid' ? 'contained' : 'outlined'}
            onClick={() => setViewMode('grid')}
            sx={{ mr: 1 }}
          >
            Cartes
          </Button>
          <Button
            variant={viewMode === 'table' ? 'contained' : 'outlined'}
            onClick={() => setViewMode('table')}
          >
            Tableau
          </Button>
        </Box>

        {/* No Data Alert */}
        {filteredSuppliers.length === 0 && (
          <Alert severity="info" sx={{ mb: 3 }}>
            {searchTerm 
              ? 'Aucun fournisseur trouvé avec ces critères de recherche.' 
              : 'Aucun fournisseur enregistré. Cliquez sur "Nouveau fournisseur" pour commencer.'}
          </Alert>
        )}

        {/* Content */}
        {viewMode === 'grid' ? (
          <Grid container spacing={3}>
            {filteredSuppliers.map((supplier) => (
              <Grid item xs={12} sm={6} md={4} key={supplier.id}>
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  transition={{ type: 'spring', stiffness: 300 }}
                >
                  <Card>
                    <CardContent>
                      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                        <Avatar sx={{ bgcolor: 'primary.main', width: 56, height: 56 }}>
                          <LocalShipping />
                        </Avatar>
                      </Box>
                      
                      <Typography variant="h6" fontWeight="bold" gutterBottom>
                        {supplier.nom}
                      </Typography>
                      
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        {supplier.codeFournisseur}
                      </Typography>

                      <Box sx={{ mt: 2 }}>
                        {supplier.contactCommercial && (
                          <Box display="flex" alignItems="center" mb={1}>
                            <Person sx={{ fontSize: 16, mr: 1, color: 'text.secondary' }} />
                            <Typography variant="body2">{supplier.contactCommercial}</Typography>
                          </Box>
                        )}
                        
                        {supplier.email && (
                          <Box display="flex" alignItems="center" mb={1}>
                            <Email sx={{ fontSize: 16, mr: 1, color: 'text.secondary' }} />
                            <Typography variant="body2" noWrap>{supplier.email}</Typography>
                          </Box>
                        )}
                        
                        {supplier.telephone && (
                          <Box display="flex" alignItems="center" mb={1}>
                            <Phone sx={{ fontSize: 16, mr: 1, color: 'text.secondary' }} />
                            <Typography variant="body2">{supplier.telephone}</Typography>
                          </Box>
                        )}

                        {supplier.delaiLivraisonMoyen && (
                          <Box display="flex" alignItems="center" mb={1}>
                            <Schedule sx={{ fontSize: 16, mr: 1, color: 'text.secondary' }} />
                            <Typography variant="body2">
                              Délai: {supplier.delaiLivraisonMoyen} jours
                            </Typography>
                          </Box>
                        )}

                        {supplier.adresse && (
                          <Box display="flex" alignItems="flex-start" mb={1}>
                            <LocationOn sx={{ fontSize: 16, mr: 1, color: 'text.secondary', mt: 0.5 }} />
                            <Typography variant="body2" sx={{ lineHeight: 1.4 }}>
                              {supplier.adresse}
                            </Typography>
                          </Box>
                        )}
                      </Box>
                    </CardContent>
                    
                    <CardActions>
                      <Button size="small" onClick={() => handleOpenDialog(supplier)}>
                        Modifier
                      </Button>
                      <Button 
                        size="small" 
                        onClick={() => handleDeleteClick(supplier)}
                        color="error"
                        startIcon={<Delete />}
                      >
                        Supprimer
                      </Button>
                    </CardActions>
                  </Card>
                </motion.div>
              </Grid>
            ))}
          </Grid>
        ) : (
          <Paper sx={{ height: 600, width: '100%' }}>
            <DataGrid
              rows={filteredSuppliers}
              columns={columns}
              pageSize={10}
              rowsPerPageOptions={[10, 25, 50]}
              checkboxSelection={false}
              disableSelectionOnClick
            />
          </Paper>
        )}

        {/* Add/Edit Dialog */}
        <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
          <DialogTitle>
            {editingSupplier ? 'Modifier le fournisseur' : 'Nouveau fournisseur'}
          </DialogTitle>
          <Formik
            initialValues={{
              nom: editingSupplier?.nom || '',
              codeFournisseur: editingSupplier?.codeFournisseur || '',
              email: editingSupplier?.email || '',
              telephone: editingSupplier?.telephone || '',
              adresse: editingSupplier?.adresse || '',
              contactCommercial: editingSupplier?.contactCommercial || '',
              delaiLivraisonMoyen: editingSupplier?.delaiLivraisonMoyen || '',
            }}
            validationSchema={validationSchema}
            onSubmit={handleSubmit}
            enableReinitialize
          >
            {({ values, errors, touched, handleChange, handleBlur, isSubmitting }) => (
              <Form>
                <DialogContent>
                  <Grid container spacing={2}>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        name="nom"
                        label="Nom du fournisseur *"
                        value={values.nom}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.nom && Boolean(errors.nom)}
                        helperText={touched.nom && errors.nom}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        name="codeFournisseur"
                        label="Code fournisseur *"
                        value={values.codeFournisseur}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.codeFournisseur && Boolean(errors.codeFournisseur)}
                        helperText={touched.codeFournisseur && errors.codeFournisseur}
                        disabled={!!editingSupplier}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        name="contactCommercial"
                        label="Contact commercial"
                        value={values.contactCommercial}
                        onChange={handleChange}
                        onBlur={handleBlur}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        name="telephone"
                        label="Téléphone"
                        value={values.telephone}
                        onChange={handleChange}
                        onBlur={handleBlur}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        name="email"
                        label="Email"
                        type="email"
                        value={values.email}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.email && Boolean(errors.email)}
                        helperText={touched.email && errors.email}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        name="adresse"
                        label="Adresse"
                        multiline
                        rows={2}
                        value={values.adresse}
                        onChange={handleChange}
                        onBlur={handleBlur}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        name="delaiLivraisonMoyen"
                        label="Délai de livraison moyen (jours)"
                        type="number"
                        value={values.delaiLivraisonMoyen}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.delaiLivraisonMoyen && Boolean(errors.delaiLivraisonMoyen)}
                        helperText={touched.delaiLivraisonMoyen && errors.delaiLivraisonMoyen}
                      />
                    </Grid>
                  </Grid>
                </DialogContent>
                <DialogActions>
                  <Button onClick={handleCloseDialog}>Annuler</Button>
                  <Button type="submit" variant="contained" disabled={isSubmitting}>
                    {isSubmitting ? 'Enregistrement...' : (editingSupplier ? 'Modifier' : 'Créer')}
                  </Button>
                </DialogActions>
              </Form>
            )}
          </Formik>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onClose={handleDeleteCancel}>
          <DialogTitle>Confirmer la suppression</DialogTitle>
          <DialogContent>
            <Typography>
              Êtes-vous sûr de vouloir supprimer le fournisseur{' '}
              <strong>{supplierToDelete?.nom}</strong> ({supplierToDelete?.codeFournisseur}) ?
            </Typography>
            <Alert severity="warning" sx={{ mt: 2 }}>
              Cette action est irréversible. Toutes les informations du fournisseur seront définitivement supprimées.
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

export default Suppliers;