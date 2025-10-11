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
  Chip, // Added missing import
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import {
  Add,
  Search,
  Edit,
  Delete,
  Email,
  Phone,
  Business,
  LocationOn,
  Person,
  Refresh,
  Block,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useSnackbar } from 'notistack';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import dataService from '../../services/dataService';

const validationSchema = Yup.object({
  nom: Yup.string().required('Nom requis'),
  codeClient: Yup.string().required('Code client requis'),
  email: Yup.string().email('Email invalide'),
  telephone: Yup.string(),
  adresse: Yup.string(),
  contactPrincipal: Yup.string(),
});

function Clients() {
  const { enqueueSnackbar } = useSnackbar();
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [viewMode, setViewMode] = useState('grid');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [clientToDelete, setClientToDelete] = useState(null);

  // Fixed: useCallback to prevent infinite re-renders
  const loadClients = useCallback(async () => {
    setLoading(true);
    try {
      const data = await dataService.getAllClients();
      const clientsArray = Array.isArray(data) ? data : [];
      const clientsWithProjectCount = clientsArray.map(client => ({
        ...client,
        nombreProjets: client.nombreProjets || client.projets?.length || 0
      }));
      setClients(clientsWithProjectCount);
    } catch (error) {
      enqueueSnackbar('Erreur lors du chargement des clients', { variant: 'error' });
      console.error('Error loading clients:', error);
      setClients([]);
    } finally {
      setLoading(false);
    }
  }, [enqueueSnackbar]);

  useEffect(() => {
    loadClients();
  }, [loadClients]); // Fixed: Added dependency

  const handleSubmit = async (values, { setSubmitting, resetForm }) => {
    try {
      if (editingClient) {
        const updatedClient = await dataService.updateClient(editingClient.id, values);
        setClients(prev => prev.map(c => 
          c.id === editingClient.id 
            ? { ...updatedClient, nombreProjets: updatedClient.nombreProjets || updatedClient.projets?.length || 0 }
            : c
        ));
        enqueueSnackbar('Client modifié avec succès', { variant: 'success' });
      } else {
        const newClient = await dataService.createClient(values);
        setClients(prev => [...prev, { ...newClient, nombreProjets: 0 }]);
        enqueueSnackbar('Client créé avec succès', { variant: 'success' });
      }
      
      handleCloseDialog();
      resetForm();
    } catch (error) {
      console.error('Error saving client:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Erreur lors de l\'enregistrement';
      enqueueSnackbar(errorMessage, { variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClick = (client) => {
    if (client.nombreProjets > 0) {
      enqueueSnackbar(
        `Impossible de supprimer ce client car il a ${client.nombreProjets} projet(s) associé(s)`,
        { variant: 'warning' }
      );
      return;
    }
    setClientToDelete(client);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!clientToDelete) return;
    
    try {
      await dataService.deleteClient(clientToDelete.id);
      setClients(prev => prev.filter(c => c.id !== clientToDelete.id));
      enqueueSnackbar('Client supprimé avec succès', { variant: 'success' });
    } catch (error) {
      const errorMessage = error.response?.data?.message || 'Erreur lors de la suppression';
      enqueueSnackbar(errorMessage, { variant: 'error' });
      console.error('Error deleting client:', error);
    } finally {
      setDeleteDialogOpen(false);
      setClientToDelete(null);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialogOpen(false);
    setClientToDelete(null);
  };

  const handleOpenDialog = (client = null) => {
    setEditingClient(client);
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setEditingClient(null);
  };

  const filteredClients = clients.filter(client =>
    client.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.codeClient?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.contactPrincipal?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const columns = [
    {
      field: 'codeClient',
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
      field: 'contactPrincipal',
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
      field: 'nombreProjets',
      headerName: 'Projets',
      width: 100,
      align: 'center',
      renderCell: (params) => (
        <Tooltip title={`${params.value} projet(s) associé(s)`}>
          <Box display="flex" alignItems="center">
            {params.value || 0}
          </Box>
        </Tooltip>
      ),
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 120,
      sortable: false,
      renderCell: (params) => (
        <Box>
          <Tooltip title="Modifier le client">
            <IconButton size="small" onClick={() => handleOpenDialog(params.row)}>
              <Edit fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip 
            title={
              params.row.nombreProjets > 0 
                ? `Impossible de supprimer - ${params.row.nombreProjets} projet(s) associé(s)`
                : "Supprimer le client"
            }
          >
            <span>
              <IconButton 
                size="small" 
                onClick={() => handleDeleteClick(params.row)}
                disabled={params.row.nombreProjets > 0}
                color={params.row.nombreProjets > 0 ? "default" : "error"}
              >
                {params.row.nombreProjets > 0 ? <Block fontSize="small" /> : <Delete fontSize="small" />}
              </IconButton>
            </span>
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
            Clients ({filteredClients.length})
          </Typography>
          <Box>
            <Tooltip title="Actualiser la liste">
              <IconButton onClick={loadClients} sx={{ mr: 1 }}>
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
              Nouveau client
            </Button>
          </Box>
        </Box>

        {/* Search Bar */}
        <Paper sx={{ p: 2, mb: 3 }}>
          <TextField
            fullWidth
            variant="outlined"
            placeholder="Rechercher un client..."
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
        {filteredClients.length === 0 && (
          <Alert severity="info" sx={{ mb: 3 }}>
            {searchTerm 
              ? 'Aucun client trouvé avec ces critères de recherche.' 
              : 'Aucun client enregistré. Cliquez sur "Nouveau client" pour commencer.'}
          </Alert>
        )}

        {/* Content */}
        {viewMode === 'grid' ? (
          <Grid container spacing={3}>
            {filteredClients.map((client) => (
              <Grid item xs={12} sm={6} md={4} key={client.id}>
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  transition={{ type: 'spring', stiffness: 300 }}
                >
                  <Card>
                    <CardContent>
                      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                        <Avatar sx={{ bgcolor: 'primary.main', width: 56, height: 56 }}>
                          <Business />
                        </Avatar>
                        {client.nombreProjets > 0 && (
                          <Tooltip title={`${client.nombreProjets} projet(s) associé(s)`}>
                            <Chip 
                              label={`${client.nombreProjets} projet(s)`} 
                              size="small" 
                              color="primary" 
                              variant="outlined"
                            />
                          </Tooltip>
                        )}
                      </Box>
                      
                      <Typography variant="h6" fontWeight="bold" gutterBottom>
                        {client.nom}
                      </Typography>
                      
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        {client.codeClient}
                      </Typography>

                      <Box sx={{ mt: 2 }}>
                        {client.contactPrincipal && (
                          <Box display="flex" alignItems="center" mb={1}>
                            <Person sx={{ fontSize: 16, mr: 1, color: 'text.secondary' }} />
                            <Typography variant="body2">{client.contactPrincipal}</Typography>
                          </Box>
                        )}
                        
                        {client.email && (
                          <Box display="flex" alignItems="center" mb={1}>
                            <Email sx={{ fontSize: 16, mr: 1, color: 'text.secondary' }} />
                            <Typography variant="body2" noWrap>{client.email}</Typography>
                          </Box>
                        )}
                        
                        {client.telephone && (
                          <Box display="flex" alignItems="center" mb={1}>
                            <Phone sx={{ fontSize: 16, mr: 1, color: 'text.secondary' }} />
                            <Typography variant="body2">{client.telephone}</Typography>
                          </Box>
                        )}

                        {client.adresse && (
                          <Box display="flex" alignItems="flex-start" mb={1}>
                            <LocationOn sx={{ fontSize: 16, mr: 1, color: 'text.secondary', mt: 0.5 }} />
                            <Typography variant="body2" sx={{ lineHeight: 1.4 }}>
                              {client.adresse}
                            </Typography>
                          </Box>
                        )}
                      </Box>
                    </CardContent>
                    
                    <CardActions>
                      <Button size="small" onClick={() => handleOpenDialog(client)}>
                        Modifier
                      </Button>
                      <Tooltip 
                        title={
                          client.nombreProjets > 0 
                            ? `Impossible de supprimer - ${client.nombreProjets} projet(s) associé(s)`
                            : "Supprimer le client"
                        }
                      >
                        <span>
                          <Button 
                            size="small" 
                            onClick={() => handleDeleteClick(client)}
                            disabled={client.nombreProjets > 0}
                            color={client.nombreProjets > 0 ? "default" : "error"}
                            startIcon={client.nombreProjets > 0 ? <Block /> : <Delete />}
                          >
                            {client.nombreProjets > 0 ? 'Bloqué' : 'Supprimer'}
                          </Button>
                        </span>
                      </Tooltip>
                    </CardActions>
                  </Card>
                </motion.div>
              </Grid>
            ))}
          </Grid>
        ) : (
          <Paper sx={{ height: 600, width: '100%' }}>
            <DataGrid
              rows={filteredClients}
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
            {editingClient ? 'Modifier le client' : 'Nouveau client'}
          </DialogTitle>
          <Formik
            initialValues={{
              nom: editingClient?.nom || '',
              codeClient: editingClient?.codeClient || '',
              email: editingClient?.email || '',
              telephone: editingClient?.telephone || '',
              adresse: editingClient?.adresse || '',
              contactPrincipal: editingClient?.contactPrincipal || '',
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
                        label="Nom du client *"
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
                        name="codeClient"
                        label="Code client *"
                        value={values.codeClient}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.codeClient && Boolean(errors.codeClient)}
                        helperText={touched.codeClient && errors.codeClient}
                        disabled={!!editingClient}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        name="contactPrincipal"
                        label="Contact principal"
                        value={values.contactPrincipal}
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
                  </Grid>
                </DialogContent>
                <DialogActions>
                  <Button onClick={handleCloseDialog}>Annuler</Button>
                  <Button type="submit" variant="contained" disabled={isSubmitting}>
                    {isSubmitting ? 'Enregistrement...' : (editingClient ? 'Modifier' : 'Créer')}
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
              Êtes-vous sûr de vouloir supprimer le client{' '}
              <strong>{clientToDelete?.nom}</strong> ({clientToDelete?.codeClient}) ?
            </Typography>
            <Alert severity="warning" sx={{ mt: 2 }}>
              Cette action est irréversible. Toutes les informations du client seront définitivement supprimées.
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

export default Clients;