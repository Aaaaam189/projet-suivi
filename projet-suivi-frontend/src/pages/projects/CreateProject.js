import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import api from '../../services/api';

import {
  Container,
  Paper,
  Typography,
  TextField,
  Button,
  Box,
  Grid,
  Stepper,
  Step,
  StepLabel,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers';
import {
  Save,
  ArrowBack,
  ArrowForward,
  Business,
  Person,
  CalendarToday,
  Description,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useSnackbar } from 'notistack';
import dayjs from 'dayjs';
import projectService from '../../services/projectService';

const validationSchema = Yup.object({
  referenceProjet: Yup.string()
    .required('Référence requise')
    .matches(/^[A-Z0-9-]+$/, 'Format: XXXX-YYYY-NNN'),
  nomProjet: Yup.string()
    .min(3, 'Nom trop court')
    .required('Nom du projet requis'),
  clientId: Yup.number()
    .required('Client requis'),
  description: Yup.string(),
  dateDebutPrevue: Yup.date()
    .required('Date de début requise'),
  dateFinPrevue: Yup.date()
    .min(Yup.ref('dateDebutPrevue'), 'La date de fin doit être après la date de début')
    .required('Date de fin requise'),
});

function CreateProject() {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const [activeStep, setActiveStep] = useState(0);
  const [clients, setClients] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  const steps = ['Informations générales', 'Dates et planning', 'Confirmation'];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
  try {
    // Fetch real clients from API
    try {
      const clientsResponse = await api.get('/api/clients');
      setClients(clientsResponse.data);
      console.log('Loaded clients:', clientsResponse.data);
    } catch (error) {
      console.error('Error loading clients:', error);
      // Use dummy data if clients API fails
      setClients([
        { id: 1, nom: 'Client Test 1', codeClient: 'CLT-001' },
        { id: 2, nom: 'Client Test 2', codeClient: 'CLT-002' },
      ]);
    }
    
    // Fetch only users with CHEF_PROJET role - CORRECTED ENDPOINT PATH
    try {
      // Note: Remove '/api' prefix since your endpoint is just '/users/roles'
      const chefsResponse = await api.get('/users/roles', {
        params: {
          roles: ['ROLE_CHEF_PROJET']
        }
      });
      
      const formattedChefs = chefsResponse.data.map(user => ({
        id: user.id,
        firstname: user.firstname || user.username,
        lastname: user.lastname || '',
        displayName: `${user.firstname || user.username} ${user.lastname || ''}`.trim()
      }));
      
      setUsers(formattedChefs);
      console.log('Loaded chefs de projet:', formattedChefs);
      
      if (formattedChefs.length === 0) {
        enqueueSnackbar('Aucun chef de projet disponible', { variant: 'info' });
      }
    } catch (error) {
      console.error('Error loading chefs de projet:', error);
      setUsers([]);
      enqueueSnackbar('Impossible de charger les chefs de projet', { variant: 'warning' });
    }
  } catch (error) {
    console.error('Error in loadData:', error);
    enqueueSnackbar('Erreur lors du chargement des données', { variant: 'error' });
  }
};

  const handleSubmit = async (values, { setSubmitting }) => {
    setLoading(true);
    
    // Debug: Check token before making request
    const token = localStorage.getItem('token');
    console.log('Current token:', token);
    
    if (!token || token === 'undefined' || token === 'null') {
      enqueueSnackbar('Vous devez être connecté pour créer un projet', { variant: 'error' });
      navigate('/login');
      return;
    }
    
    try {
      // Format dates properly for API
      const formattedData = {
        ...values,
        dateDebutPrevue: values.dateDebutPrevue ? dayjs(values.dateDebutPrevue).format('YYYY-MM-DDTHH:mm:ss') : null,
        dateFinPrevue: values.dateFinPrevue ? dayjs(values.dateFinPrevue).format('YYYY-MM-DDTHH:mm:ss') : null,
      };
      
      console.log('Sending project data:', formattedData);
      
      const response = await projectService.createProject(formattedData);
      console.log('Project created successfully:', response);
      
      enqueueSnackbar('Projet créé avec succès!', { variant: 'success' });
      navigate('/projects');
    } catch (error) {
      console.error('Error creating project:', error);
      const errorMessage = error.message || 'Erreur lors de la création du projet';
      enqueueSnackbar(errorMessage, { variant: 'error' });
    } finally {
      setLoading(false);
      setSubmitting(false);
    }
  };

  const generateReference = () => {
    const year = new Date().getFullYear();
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `PRJ-${year}-${random}`;
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <Box display="flex" alignItems="center" mb={3}>
          <Button
            startIcon={<ArrowBack />}
            onClick={() => navigate('/projects')}
            sx={{ mr: 2 }}
          >
            Retour
          </Button>
          <Typography variant="h4" fontWeight="bold">
            Nouveau projet
          </Typography>
        </Box>

        {/* Stepper */}
        <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        {/* Form */}
        <Paper sx={{ p: 4 }}>
          <Formik
            initialValues={{
              referenceProjet: generateReference(),
              nomProjet: '',
              clientId: '',
              chefProjetId: '',
              description: '',
              dateDebutPrevue: null,
              dateFinPrevue: null,
            }}
            validationSchema={validationSchema}
            onSubmit={handleSubmit}
          >
            {({ values, errors, touched, handleChange, handleBlur, setFieldValue, isSubmitting }) => (
              <Form>
                {activeStep === 0 && (
                  <Grid container spacing={3}>
                    <Grid item xs={12} md={6}>
                      <TextField
                        fullWidth
                        id="referenceProjet"
                        name="referenceProjet"
                        label="Référence du projet"
                        value={values.referenceProjet}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.referenceProjet && Boolean(errors.referenceProjet)}
                        helperText={touched.referenceProjet && errors.referenceProjet}
                      />
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <TextField
                        fullWidth
                        id="nomProjet"
                        name="nomProjet"
                        label="Nom du projet"
                        value={values.nomProjet}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.nomProjet && Boolean(errors.nomProjet)}
                        helperText={touched.nomProjet && errors.nomProjet}
                      />
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <FormControl fullWidth error={touched.clientId && Boolean(errors.clientId)}>
                        <InputLabel>Client</InputLabel>
                        <Select
                          id="clientId"
                          name="clientId"
                          value={values.clientId}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          label="Client"
                        >
                          {clients.map((client) => (
                            <MenuItem key={client.id} value={client.id}>
                              {client.nom} ({client.codeClient})
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <FormControl fullWidth>
                        <InputLabel>Chef de projet</InputLabel>
                        <Select
                          id="chefProjetId"
                          name="chefProjetId"
                          value={values.chefProjetId}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          label="Chef de projet"
                        >
                          <MenuItem value="">
                            <em>Non assigné</em>
                          </MenuItem>
                          {users.map((user) => (
                            <MenuItem key={user.id} value={user.id}>
                              {user.firstname} {user.lastname}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>

                    <Grid item xs={12}>
                      <TextField
                        fullWidth
                        multiline
                        rows={4}
                        id="description"
                        name="description"
                        label="Description"
                        value={values.description}
                        onChange={handleChange}
                        onBlur={handleBlur}
                      />
                    </Grid>
                  </Grid>
                )}

                {activeStep === 1 && (
                  <Grid container spacing={3}>
                    <Grid item xs={12} md={6}>
                      <DatePicker
                        label="Date de début prévue"
                        value={values.dateDebutPrevue}
                        onChange={(value) => setFieldValue('dateDebutPrevue', value)}
                        slotProps={{
                          textField: {
                            fullWidth: true,
                            error: touched.dateDebutPrevue && Boolean(errors.dateDebutPrevue),
                            helperText: touched.dateDebutPrevue && errors.dateDebutPrevue,
                          },
                        }}
                      />
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <DatePicker
                        label="Date de fin prévue"
                        value={values.dateFinPrevue}
                        onChange={(value) => setFieldValue('dateFinPrevue', value)}
                        slotProps={{
                          textField: {
                            fullWidth: true,
                            error: touched.dateFinPrevue && Boolean(errors.dateFinPrevue),
                            helperText: touched.dateFinPrevue && errors.dateFinPrevue,
                          },
                        }}
                      />
                    </Grid>
                  </Grid>
                )}

                {activeStep === 2 && (
                  <Box>
                    <Typography variant="h6" gutterBottom>
                      Résumé du projet
                    </Typography>
                    <Grid container spacing={2}>
                      <Grid item xs={12} md={6}>
                        <Typography variant="body2" color="text.secondary">
                          Référence
                        </Typography>
                        <Typography variant="body1" fontWeight="bold">
                          {values.referenceProjet}
                        </Typography>
                      </Grid>
                      <Grid item xs={12} md={6}>
                        <Typography variant="body2" color="text.secondary">
                          Nom du projet
                        </Typography>
                        <Typography variant="body1" fontWeight="bold">
                          {values.nomProjet}
                        </Typography>
                      </Grid>
                      <Grid item xs={12} md={6}>
                        <Typography variant="body2" color="text.secondary">
                          Client
                        </Typography>
                        <Typography variant="body1" fontWeight="bold">
                          {clients.find(c => c.id === values.clientId)?.nom || 'Non défini'}
                        </Typography>
                      </Grid>
                      <Grid item xs={12} md={6}>
                        <Typography variant="body2" color="text.secondary">
                          Dates
                        </Typography>
                        <Typography variant="body1" fontWeight="bold">
                          {values.dateDebutPrevue && values.dateFinPrevue ? 
                            `Du ${dayjs(values.dateDebutPrevue).format('DD/MM/YYYY')} au ${dayjs(values.dateFinPrevue).format('DD/MM/YYYY')}` :
                            'Non définies'}
                        </Typography>
                      </Grid>
                    </Grid>

                    <Alert severity="info" sx={{ mt: 3 }}>
                      7 jalons seront automatiquement créés pour ce projet après sa création.
                    </Alert>
                  </Box>
                )}

                {/* Action Buttons */}
                <Box display="flex" justifyContent="space-between" mt={4}>
                  <Button
                    disabled={activeStep === 0}
                    onClick={() => setActiveStep(activeStep - 1)}
                  >
                    Précédent
                  </Button>
                  
                  {activeStep === steps.length - 1 ? (
                    <Button
                      type="submit"
                      variant="contained"
                      startIcon={loading ? <CircularProgress size={20} /> : <Save />}
                      disabled={isSubmitting || loading}
                    >
                      Créer le projet
                    </Button>
                  ) : (
                    <Button
                      variant="contained"
                      onClick={() => setActiveStep(activeStep + 1)}
                      endIcon={<ArrowForward />}
                    >
                      Suivant
                    </Button>
                  )}
                </Box>
              </Form>
            )}
          </Formik>
        </Paper>
      </motion.div>
    </Container>
  );
  
}

export default CreateProject;