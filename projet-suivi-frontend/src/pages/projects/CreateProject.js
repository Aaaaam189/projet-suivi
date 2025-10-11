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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  List,
  ListItem,
  ListItemText,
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
  Group,
  Assignment,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useSnackbar } from 'notistack';
import dayjs from 'dayjs';
import projectService from '../../services/projectService';
import userService from '../../services/userService';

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

// Milestone configuration
const MILESTONE_CONFIG = [
  { 
    type: 'SAISIE_COMMANDE', 
    name: 'Saisie de la commande', 
    requiredRole: 'ROLE_CHEF_PROJET',
    description: 'Informations client, référence, type de projet'
  },
  { 
    type: 'SAISIE_NOMENCLATURE', 
    name: 'Saisie de la nomenclature', 
    requiredRole: 'ROLE_CHEF_PROJET',
    description: 'Liste des pièces avec quantités, descriptions'
  },
  { 
    type: 'SAISIE_BONS_COMMANDE', 
    name: 'Saisie des bons de commande', 
    requiredRole: 'ROLE_ACHETEUR',
    description: 'Enregistrement des bons d\'achat émis'
  },
  { 
    type: 'RECEPTION_ARTICLES', 
    name: 'Réception des articles', 
    requiredRole: 'ROLE_LOGISTIQUE',
    description: 'Validation des livraisons, quantités reçues vs attendues'
  },
  { 
    type: 'PLANS_ARTICLES', 
    name: 'Plans des articles', 
    requiredRole: 'ROLE_CHEF_PROJET',
    description: 'Ajout et consultation des fichiers techniques/designs'
  },
  { 
    type: 'PRODUCTION', 
    name: 'Production', 
    requiredRole: 'ROLE_RESPONSABLE_PRODUCTION',
    description: 'Lancement de production, statut (en cours, terminé)'
  },
  { 
    type: 'EXPEDITION', 
    name: 'Expédition', 
    requiredRole: 'ROLE_LOGISTIQUE',
    description: 'Confirmation d\'expédition, documents transport'
  },
];

function CreateProject() {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const [activeStep, setActiveStep] = useState(0);
  const [clients, setClients] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [assignments, setAssignments] = useState({});
  const [availableUsers, setAvailableUsers] = useState({});
  const [loadingUsers, setLoadingUsers] = useState(false);

  const steps = ['Informations générales', 'Dates et planning', 'Assignation des jalons', 'Confirmation'];

  useEffect(() => {
    loadData();
    loadUsersByRole();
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
      
      // Fetch only users with CHEF_PROJET role
      try {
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

  const loadUsersByRole = async () => {
    setLoadingUsers(true);
    try {
      const roles = [...new Set(MILESTONE_CONFIG.map(m => m.requiredRole))];
      const usersByRole = {};
      
      console.log('🔍 Loading users for roles:', roles);
      
      for (const role of roles) {
        try {
          console.log(`🔄 Fetching users for role: ${role}`);
          
          // Try different API endpoints - your backend might use a different path
          let users = [];
          
          // Option 1: Try the roles endpoint
          try {
            const response = await api.get('/users/roles', {
              params: { roles: [role] }
            });
            users = response.data;
            console.log(`✅ Success from /users/roles for ${role}:`, users);
          } catch (error1) {
            console.log(`❌ /users/roles failed for ${role}:`, error1.response?.data || error1.message);
            
            // Option 2: Try getting all users and filter client-side
            try {
              const allUsersResponse = await api.get('/users/');
              users = allUsersResponse.data.filter(user => user.role === role);
              console.log(`✅ Fallback: Found ${users.length} users for ${role} from all users`);
            } catch (error2) {
              console.log(`❌ Fallback also failed for ${role}:`, error2.message);
              users = []; // Empty array as last resort
            }
          }
          
          usersByRole[role] = users.map(user => ({
            id: user.id,
            name: `${user.firstname || user.username} ${user.lastname || ''}`.trim(),
            email: user.email,
            role: user.role
          }));
          
        } catch (error) {
          console.error(`💥 Error loading users for role ${role}:`, error);
          usersByRole[role] = [];
          enqueueSnackbar(`Impossible de charger les utilisateurs pour le rôle ${role.replace('ROLE_', '')}`, { 
            variant: 'warning' 
          });
        }
      }
      
      setAvailableUsers(usersByRole);
      console.log('🎯 Final users by role:', usersByRole);
      
      // Show summary
      Object.entries(usersByRole).forEach(([role, users]) => {
        console.log(`📊 ${role}: ${users.length} users`);
      });
      
    } catch (error) {
      console.error('💥 Error in loadUsersByRole:', error);
      enqueueSnackbar('Erreur lors du chargement des utilisateurs par rôle', { variant: 'error' });
    } finally {
      setLoadingUsers(false);
    }
  };

  const debugAvailableUsers = () => {
    console.log('🔍 DEBUG: Available users by role:');
    Object.entries(availableUsers).forEach(([role, users]) => {
      console.log(`   ${role}:`, users.map(u => ({ id: u.id, name: u.name })));
    });
  };

  const handleAssignmentChange = (milestoneType, userId) => {
    setAssignments(prev => ({
      ...prev,
      [milestoneType]: userId
    }));
    console.log(`📝 Assignment changed: ${milestoneType} -> User ID: ${userId}`);
  };

  const handleSubmit = async (values, { setSubmitting }) => {
    setLoading(true);
    
    try {
      console.log('🔍 === DEBUG START ===');
      
      // 1. Check assignments state
      console.log('📋 Assignments state:', assignments);
      
      // 2. Check available users
      console.log('👥 Available users by role:', availableUsers);
      debugAvailableUsers();
      
      // 3. Format assignments with NUMBER conversion
      const milestoneAssignments = Object.entries(assignments)
        .filter(([_, userId]) => userId)
        .map(([milestoneType, assignedUserId]) => {
          // Convert to number to ensure backend compatibility
          const numericUserId = Number(assignedUserId);
          console.log(`🔄 Converting user ID: ${assignedUserId} (${typeof assignedUserId}) -> ${numericUserId} (${typeof numericUserId})`);
          
          return {
            milestoneType,
            assignedUserId: numericUserId,
            dueDate: values.dateFinPrevue ? dayjs(values.dateFinPrevue).format('YYYY-MM-DDTHH:mm:ss') : null
          };
        });

      console.log('📤 Formatted milestoneAssignments:', milestoneAssignments);
      
      // 4. Verify each assigned user exists in availableUsers
      milestoneAssignments.forEach(assignment => {
        const milestoneConfig = MILESTONE_CONFIG.find(m => m.type === assignment.milestoneType);
        const usersForRole = availableUsers[milestoneConfig.requiredRole] || [];
        const userExists = usersForRole.some(user => user.id === assignment.assignedUserId);
        
        console.log(`✅ ${assignment.milestoneType}: User ID ${assignment.assignedUserId} exists in availableUsers: ${userExists}`);
        
        if (!userExists) {
          console.error(`❌ USER NOT FOUND: ${assignment.milestoneType} - User ID ${assignment.assignedUserId} not in availableUsers!`);
          console.log('   Available users for this role:', usersForRole);
        }
      });

      // 5. Prepare final data
      const formattedData = {
        ...values,
        dateDebutPrevue: values.dateDebutPrevue ? dayjs(values.dateDebutPrevue).format('YYYY-MM-DDTHH:mm:ss') : null,
        dateFinPrevue: values.dateFinPrevue ? dayjs(values.dateFinPrevue).format('YYYY-MM-DDTHH:mm:ss') : null,
        milestoneAssignments: milestoneAssignments.length > 0 ? milestoneAssignments : undefined
      };

      console.log('🚀 Final data to send:', JSON.stringify(formattedData, null, 2));
      console.log('🔍 === DEBUG END ===');

      // 6. Make the API call
      console.log('📡 Sending request to create project...');
      const response = await projectService.createProject(formattedData);
      console.log('✅ Project created successfully:', response);
      
      enqueueSnackbar('Projet créé avec succès!', { variant: 'success' });
      navigate('/projects');
      
    } catch (error) {
      console.error('❌ === ERROR DETAILS ===');
      console.error('Error type:', error.constructor.name);
      console.error('Error message:', error.message);
      console.error('Error response data:', error.response?.data);
      console.error('Error response status:', error.response?.status);
      console.error('Error config:', error.config);
      
      // More specific error handling
      if (error.response?.status === 404) {
        enqueueSnackbar('Erreur: Utilisateur non trouvé dans la base de données', { variant: 'error' });
      } else if (error.response?.status === 500) {
        enqueueSnackbar('Erreur serveur lors de la création du projet', { variant: 'error' });
      } else {
        const errorMessage = error.response?.data?.message || error.message || 'Erreur lors de la création du projet';
        enqueueSnackbar(errorMessage, { variant: 'error' });
      }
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

  const getAssignedUserName = (milestoneType) => {
    const assignedUserId = assignments[milestoneType];
    if (!assignedUserId) return null;
    
    const milestoneConfig = MILESTONE_CONFIG.find(m => m.type === milestoneType);
    const usersForRole = availableUsers[milestoneConfig.requiredRole] || [];
    const user = usersForRole.find(u => u.id === assignedUserId);
    return user ? user.name : null;
  };

  // Temporary function to test without assignments
  const handleSubmitWithoutAssignments = async (values, { setSubmitting }) => {
    setLoading(true);
    
    try {
      console.log('🧪 TESTING: Creating project WITHOUT assignments');
      
      const formattedData = {
        ...values,
        dateDebutPrevue: values.dateDebutPrevue ? dayjs(values.dateDebutPrevue).format('YYYY-MM-DDTHH:mm:ss') : null,
        dateFinPrevue: values.dateFinPrevue ? dayjs(values.dateFinPrevue).format('YYYY-MM-DDTHH:mm:ss') : null,
        // milestoneAssignments: undefined // Skip assignments for testing
      };
      
      console.log('🚀 Sending data WITHOUT assignments:', formattedData);
      
      const response = await projectService.createProject(formattedData);
      console.log('✅ Project created successfully WITHOUT assignments:', response);
      
      enqueueSnackbar('Projet créé avec succès!', { variant: 'success' });
      navigate('/projects');
    } catch (error) {
      console.error('❌ Error creating project without assignments:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Erreur lors de la création du projet';
      enqueueSnackbar(errorMessage, { variant: 'error' });
    } finally {
      setLoading(false);
      setSubmitting(false);
    }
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
            onSubmit={handleSubmit} // Use handleSubmitWithoutAssignments for testing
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
                    <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Group /> Assignation des responsables de jalons
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                      Assignez un responsable pour chaque jalon du projet. Le système validera que l'utilisateur a le rôle approprié.
                    </Typography>

                    {loadingUsers ? (
                      <Box display="flex" justifyContent="center" alignItems="center" py={4}>
                        <CircularProgress />
                        <Typography sx={{ ml: 2 }}>Chargement des utilisateurs...</Typography>
                      </Box>
                    ) : (
                      <TableContainer component={Paper} variant="outlined">
                        <Table>
                          <TableHead>
                            <TableRow>
                              <TableCell>Jalon</TableCell>
                              <TableCell>Description</TableCell>
                              <TableCell>Rôle requis</TableCell>
                              <TableCell>Responsable assigné</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {MILESTONE_CONFIG.map((milestone) => {
                              const usersForRole = availableUsers[milestone.requiredRole] || [];
                              const hasUsers = usersForRole.length > 0;
                              const currentAssignment = assignments[milestone.type];
                              
                              return (
                                <TableRow key={milestone.type}>
                                  <TableCell>
                                    <Typography fontWeight="bold">{milestone.name}</Typography>
                                  </TableCell>
                                  <TableCell>
                                    <Typography variant="body2" color="text.secondary">
                                      {milestone.description}
                                    </Typography>
                                  </TableCell>
                                  <TableCell>
                                    <Chip 
                                      label={milestone.requiredRole.replace('ROLE_', '')} 
                                      size="small" 
                                      color="primary"
                                      variant="outlined"
                                    />
                                  </TableCell>
                                  <TableCell>
                                    <FormControl fullWidth size="small" error={!hasUsers}>
                                      <Select
                                        value={currentAssignment || ''}
                                        onChange={(e) => handleAssignmentChange(milestone.type, e.target.value)}
                                        displayEmpty
                                        disabled={!hasUsers}
                                      >
                                        <MenuItem value="">
                                          <em>
                                            {hasUsers ? 'Non assigné' : 'Aucun utilisateur disponible'}
                                          </em>
                                        </MenuItem>
                                        {usersForRole.map((user) => (
                                          <MenuItem key={user.id} value={user.id}>
                                            {user.name} ({user.email}) - ID: {user.id}
                                          </MenuItem>
                                        ))}
                                      </Select>
                                    </FormControl>
                                    {!hasUsers && (
                                      <Typography variant="caption" color="error" sx={{ mt: 0.5, display: 'block' }}>
                                        Aucun utilisateur avec le rôle {milestone.requiredRole.replace('ROLE_', '')} trouvé
                                      </Typography>
                                    )}
                                    {currentAssignment && (
                                      <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                                        User ID sélectionné: {currentAssignment}
                                      </Typography>
                                    )}
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    )}

                    <Alert severity="info" sx={{ mt: 2 }}>
                      Les jalons seront automatiquement créés avec les responsables assignés. 
                      Chaque responsable recevra une notification lorsqu'un jalon devient actif.
                    </Alert>

                    {/* Debug info */}
                    <Box sx={{ mt: 2, p: 2, backgroundColor: '#f5f5f5', borderRadius: 1 }}>
                      <Typography variant="caption" fontWeight="bold">
                        Debug Info:
                      </Typography>
                      <Typography variant="caption" display="block">
                        Assignments: {JSON.stringify(assignments)}
                      </Typography>
                    </Box>
                  </Box>
                )}

                {activeStep === 3 && (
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

                      {/* Assignments Summary */}
                      <Grid item xs={12}>
                        <Typography variant="subtitle1" fontWeight="bold" gutterBottom sx={{ mt: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Assignment /> Assignations des jalons:
                        </Typography>
                        <List dense>
                          {MILESTONE_CONFIG.map((milestone) => {
                            const assignedUserName = getAssignedUserName(milestone.type);
                            const assignedUserId = assignments[milestone.type];
                            
                            return (
                              <ListItem key={milestone.type} divider>
                                <ListItemText
                                  primary={milestone.name}
                                  secondary={
                                    assignedUserName 
                                      ? `Assigné à: ${assignedUserName} (ID: ${assignedUserId})`
                                      : 'Non assigné'
                                  }
                                />
                                <Chip 
                                  label={assignedUserName ? 'Assigné' : 'Non assigné'} 
                                  color={assignedUserName ? 'success' : 'default'}
                                  size="small"
                                  variant={assignedUserName ? 'filled' : 'outlined'}
                                />
                              </ListItem>
                            );
                          })}
                        </List>
                      </Grid>
                    </Grid>

                    <Alert severity="info" sx={{ mt: 3 }}>
                      {Object.keys(assignments).filter(key => assignments[key]).length} jalons sur {MILESTONE_CONFIG.length} seront assignés à des responsables.
                    </Alert>

                    {/* Test button */}
                    <Box sx={{ mt: 2 }}>
                      <Button
                        variant="outlined"
                        color="secondary"
                        onClick={() => {
                          // Switch to test version without assignments
                          const formik = document.querySelector('form');
                          if (formik) {
                            formik.onsubmit = (e) => {
                              e.preventDefault();
                              handleSubmitWithoutAssignments(values, { setSubmitting: () => {} });
                            };
                            formik.dispatchEvent(new Event('submit'));
                          }
                        }}
                      >
                        🧪 Tester sans assignations
                      </Button>
                    </Box>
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
                      {loading ? 'Création...' : 'Créer le projet'}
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