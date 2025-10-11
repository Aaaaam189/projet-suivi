import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Box,
  Grid,
  Tabs,
  Tab,
  Chip,
  Button,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  Card,
  CardContent,
  Stepper,
  Step,
  StepLabel,
  StepContent,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  Avatar,
  Badge,
  IconButton,
  Tooltip,
  CircularProgress,
  Snackbar,
  Menu,
  MenuItem,
} from '@mui/material';
import {
  ArrowBack,
  Edit,
  CheckCircle,
  Schedule,
  Assignment,
  Save,
  Cancel,
  Person,
  CheckCircleOutline,
  PendingActions,
  Warning,
  Block,
  Lock,
  Error as ErrorIcon,
  PlayArrow,
  MoreVert,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useSnackbar } from 'notistack';
import dataService from '../../services/dataService';
import projectService from '../../services/projectService';
import milestoneService from '../../services/milestoneService';

function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const [tabValue, setTabValue] = useState(0);
  const [project, setProject] = useState(null);
  const [jalons, setJalons] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [loading, setLoading] = useState(true);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [validationDialogOpen, setValidationDialogOpen] = useState(false);
  const [selectedJalon, setSelectedJalon] = useState(null);
  const [validationComment, setValidationComment] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  
  // State for Saisie de Commande validation
  const [saisieCommandeMilestone, setSaisieCommandeMilestone] = useState(null);
  const [saisieCommandeDialogOpen, setSaisieCommandeDialogOpen] = useState(false);
  const [saisieCommandeComment, setSaisieCommandeComment] = useState('');
  
  // State for Admin validation menu
  const [adminMenuAnchor, setAdminMenuAnchor] = useState(null);
  const [selectedJalonForAdmin, setSelectedJalonForAdmin] = useState(null);

  useEffect(() => {
    fetchProjectDetails();
    loadCurrentUser();
  }, [id]);

  const loadCurrentUser = async () => {
    try {
      const userData = JSON.parse(localStorage.getItem('user') || '{}');
      setCurrentUser(userData);
    } catch (error) {
      console.error('Error loading current user:', error);
    }
  };

  const fetchProjectDetails = async () => {
    setLoading(true);
    try {
      const projectData = await dataService.getProject(id);
      const milestonesData = await projectService.getProjectJalons(id);
      
      setProject(projectData);
      setEditForm(projectData);
      setJalons(milestonesData);
      console.log('Loaded project milestones:', milestonesData);

      // Find Saisie de Commande milestone
      const saisieCommande = milestonesData.find(j => j.type === 'SAISIE_COMMANDE');
      setSaisieCommandeMilestone(saisieCommande);

    } catch (error) {
      console.error('Error fetching project details:', error);
      enqueueSnackbar('Erreur lors du chargement du projet', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Handler for Saisie de Commande validation
  const handleValidateSaisieCommande = async () => {
    if (!saisieCommandeMilestone) return;
    
    try {
      const validationData = {
        valide: true,
        commentaires: saisieCommandeComment,
        forceValidation: false
      };
      
      await projectService.validateMilestone(saisieCommandeMilestone.id, validationData);
      enqueueSnackbar('Saisie de commande validée avec succès!', { variant: 'success' });
      setSaisieCommandeDialogOpen(false);
      setSaisieCommandeComment('');
      
      // Auto-start the next milestone
      await autoStartNextMilestone(saisieCommandeMilestone.ordre);
      
      fetchProjectDetails();
    } catch (error) {
      console.error('Error validating saisie de commande:', error);
      enqueueSnackbar(
        error.response?.data?.message || 'Erreur lors de la validation', 
        { variant: 'error' }
      );
    }
  };

  // Auto-start the next milestone when current one is validated
  const autoStartNextMilestone = async (currentOrder) => {
    try {
      const nextJalon = jalons.find(j => j.ordre === currentOrder + 1);
      if (nextJalon && nextJalon.statut === 'NON_DEMARRE') {
        await projectService.updateMilestoneStatus(nextJalon.id, 'EN_COURS');
        enqueueSnackbar(`Le jalon "${nextJalon.nom}" a été automatiquement démarré`, { variant: 'info' });
      }
    } catch (error) {
      console.error('Error auto-starting next milestone:', error);
    }
  };

  // Check if user can validate Saisie de Commande
  const canValidateSaisieCommande = () => {
    if (!saisieCommandeMilestone || !currentUser) return false;
    
    // Only the assigned Chef de Projet or Admin can validate
    return isProjectChefProjet() || isAdmin();
  };

  // Check if current user is the Chef de Projet of this project
  const isProjectChefProjet = () => {
    if (!currentUser || !project) return false;
    return currentUser.id === project.chefProjetId;
  };

  // Admin validation handler for any milestone
  const handleAdminValidate = async (jalon, isValid) => {
    try {
      const validationData = {
        valide: isValid,
        commentaires: validationComment,
        forceValidation: true // Admin can force validation
      };
      
      await projectService.validateMilestone(jalon.id, validationData);
      enqueueSnackbar(`Jalon "${jalon.nom}" ${isValid ? 'validé' : 'rejeté'} par Admin`, { variant: 'success' });
      setAdminMenuAnchor(null);
      setValidationComment('');
      setSelectedJalonForAdmin(null);
      
      // Auto-start next milestone if validated
      if (isValid) {
        await autoStartNextMilestone(jalon.ordre);
      }
      
      fetchProjectDetails();
      
    } catch (error) {
      console.error('Error with admin validation:', error);
      enqueueSnackbar(
        error.response?.data?.message || `Erreur lors de la ${isValid ? 'validation' : 'rejet'}`, 
        { variant: 'error' }
      );
    }
  };

  // Admin status update for any milestone
  const handleAdminStatusUpdate = async (jalon, newStatus) => {
    try {
      await projectService.updateMilestoneStatus(jalon.id, newStatus);
      enqueueSnackbar(`Statut du jalon "${jalon.nom}" mis à jour par Admin`, { variant: 'success' });
      setAdminMenuAnchor(null);
      setSelectedJalonForAdmin(null);
      fetchProjectDetails();
      
    } catch (error) {
      console.error('Error with admin status update:', error);
      enqueueSnackbar(
        error.response?.data?.message || 'Erreur lors de la mise à jour du statut', 
        { variant: 'error' }
      );
    }
  };

  // Check if user is Admin
  const isAdmin = () => {
    return currentUser?.role === 'ROLE_ADMIN';
  };

  const handleEditToggle = () => {
    if (isEditing) {
      setEditForm(project);
      setIsEditing(false);
    } else {
      setIsEditing(true);
    }
  };

  const handleSave = async () => {
    try {
      const updatedProject = await dataService.updateProject(id, editForm);
      setProject(updatedProject);
      setIsEditing(false);
      setSaveDialogOpen(false);
      enqueueSnackbar('Projet modifié avec succès', { variant: 'success' });
    } catch (error) {
      console.error('Error updating project:', error);
      enqueueSnackbar(
        error.response?.data?.message || 'Erreur lors de la modification du projet', 
        { variant: 'error' }
      );
    }
  };

  const handleInputChange = (field, value) => {
    setEditForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Validation handler
  const handleValidateJalon = async (jalonId, isValid) => {
    try {
      const validationData = {
        valide: isValid,
        commentaires: validationComment,
        forceValidation: false
      };

      await projectService.validateMilestone(jalonId, validationData);
      
      enqueueSnackbar(`Jalon ${isValid ? 'validé' : 'rejeté'} avec succès`, { variant: 'success' });
      setValidationDialogOpen(false);
      setValidationComment('');
      
      // Auto-start next milestone if validated
      if (isValid) {
        const currentJalon = jalons.find(j => j.id === jalonId);
        if (currentJalon) {
          await autoStartNextMilestone(currentJalon.ordre);
        }
      }
      
      fetchProjectDetails();
      
    } catch (error) {
      console.error('Error validating milestone:', error);
      enqueueSnackbar(
        error.response?.data?.message || `Erreur lors de la ${isValid ? 'validation' : 'rejet'} du jalon`, 
        { variant: 'error' }
      );
    }
  };

  // Submission handler
  const handleSubmitForValidation = async () => {
    if (!selectedJalon) return;
    
    try {
      await projectService.submitMilestoneForValidation(selectedJalon.id, {
        commentaires: validationComment
      });
      
      enqueueSnackbar('Jalon soumis pour validation avec succès', { variant: 'success' });
      setValidationDialogOpen(false);
      setValidationComment('');
      setSelectedJalon(null);
      fetchProjectDetails();
      
    } catch (error) {
      console.error('Error submitting for validation:', error);
      enqueueSnackbar(
        error.response?.data?.message || 'Erreur lors de la soumission pour validation', 
        { variant: 'error' }
      );
    }
  };

  // Status update
  const handleUpdateMilestoneStatus = async (jalonId, newStatus) => {
    try {
      await projectService.updateMilestoneStatus(jalonId, newStatus);
      enqueueSnackbar('Statut du jalon mis à jour', { variant: 'success' });
      
      // If validating a milestone, auto-start the next one
      if (newStatus === 'VALIDE') {
        const currentJalon = jalons.find(j => j.id === jalonId);
        if (currentJalon) {
          await autoStartNextMilestone(currentJalon.ordre);
        }
      }
      
      fetchProjectDetails();
      
    } catch (error) {
      console.error('Error updating milestone status:', error);
      enqueueSnackbar(
        error.response?.data?.message || 'Erreur lors de la mise à jour du statut', 
        { variant: 'error' }
      );
    }
  };

  // FIXED: Enhanced permission check - Only allow validation for assigned users or project Chef de Projet/Admin
  const canUserValidate = (jalon) => {
    // Admin can always validate
    if (isAdmin()) {
      return true;
    }
    
    // Project Chef de Projet can validate milestones in their own project
    if (isProjectChefProjet()) {
      return true;
    }
    
    // For other roles, check if they are specifically assigned to this milestone
    return isUserAssigned(jalon) && milestoneService.hasCorrectRoleForMilestone(currentUser, jalon.type);
  };

  const isUserAssigned = (jalon) => {
    return currentUser && jalon.assignedUserId === currentUser.id;
  };

  const getJalonIcon = (statut) => {
    switch (statut) {
      case 'VALIDE':
        return <CheckCircle color="success" />;
      case 'EN_COURS':
        return <Schedule color="primary" />;
      case 'EN_VALIDATION':
        return <PendingActions color="warning" />;
      case 'BLOQUE':
        return <Block color="error" />;
      case 'TERMINE':
        return <CheckCircleOutline color="info" />;
      default:
        return <Assignment color="disabled" />;
    }
  };

  const getJalonColor = (statut) => {
    switch (statut) {
      case 'VALIDE':
        return 'success';
      case 'EN_COURS':
        return 'primary';
      case 'EN_VALIDATION':
        return 'warning';
      case 'BLOQUE':
        return 'error';
      case 'TERMINE':
        return 'info';
      default:
        return 'default';
    }
  };

  // Check if milestone should show validation button
  const shouldShowValidationButton = (jalon) => {
    // Only show validation button for milestones that are EN_COURS
    return jalon.statut === 'EN_COURS' && (isUserAssigned(jalon) || canUserValidate(jalon));
  };

  if (loading) {
    return (
      <Container sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <Box textAlign="center">
          <CircularProgress />
          <Typography variant="h6" sx={{ mt: 2 }}>Chargement du projet...</Typography>
        </Box>
      </Container>
    );
  }

  if (!project) {
    return (
      <Container>
        <Alert severity="error" sx={{ mt: 2 }}>
          Projet non trouvé
        </Alert>
        <Button 
          startIcon={<ArrowBack />} 
          onClick={() => navigate('/projects')}
          sx={{ mt: 2 }}
        >
          Retour aux projets
        </Button>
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
          <Box display="flex" alignItems="center">
            <Button
              startIcon={<ArrowBack />}
              onClick={() => navigate('/projects')}
              sx={{ mr: 2 }}
            >
              Retour aux projets
            </Button>
            {isEditing ? (
              <TextField
                value={editForm.nomProjet || ''}
                onChange={(e) => handleInputChange('nomProjet', e.target.value)}
                variant="outlined"
                size="small"
                sx={{ 
                  minWidth: 300,
                  '& .MuiOutlinedInput-root': {
                    fontSize: '1.5rem',
                    fontWeight: 'bold',
                  }
                }}
              />
            ) : (
              <Typography variant="h4" fontWeight="bold">
                {project.nomProjet}
              </Typography>
            )}
          </Box>
          <Box display="flex" gap={1}>
            {isEditing ? (
              <>
                <Button
                  variant="outlined"
                  startIcon={<Cancel />}
                  onClick={handleEditToggle}
                  color="secondary"
                >
                  Annuler
                </Button>
                <Button
                  variant="contained"
                  startIcon={<Save />}
                  onClick={() => setSaveDialogOpen(true)}
                  color="primary"
                >
                  Enregistrer
                </Button>
              </>
            ) : (
              <Button
                variant="contained"
                startIcon={<Edit />}
                onClick={handleEditToggle}
              >
                Modifier
              </Button>
            )}
          </Box>
        </Box>

        {/* Saisie de Commande Validation Card - HIDDEN VISUALLY */}
        {saisieCommandeMilestone && false && (
          <Card sx={{ mb: 3, border: 2, borderColor: 'primary.main', backgroundColor: 'primary.light' }}>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                <Box flex="1">
                  <Typography variant="h5" color="primary" gutterBottom>
                    🚀 Saisie de Commande - Prêt à Démarrer
                  </Typography>
                  <Typography variant="body1" color="text.secondary" paragraph>
                    Ce jalon a été créé automatiquement lors de la création du projet. 
                    <strong> Validation manuelle requise</strong> pour démarrer le processus.
                  </Typography>
                  
                  <Box display="flex" gap={2} alignItems="center" flexWrap="wrap">
                    <Chip 
                      label={saisieCommandeMilestone.statut === 'VALIDE' ? '✅ Validé' : '⏳ En attente de validation'}
                      color={saisieCommandeMilestone.statut === 'VALIDE' ? 'success' : 'warning'}
                      variant="outlined"
                      size="medium"
                    />
                    
                    {saisieCommandeMilestone.assignedUserName && (
                      <Chip 
                        icon={<Person />}
                        label={`Assigné à: ${saisieCommandeMilestone.assignedUserName}`}
                        variant="outlined"
                        size="small"
                      />
                    )}
                    
                    <Chip 
                      label={`Ordre: ${saisieCommandeMilestone.ordre}`}
                      variant="outlined"
                      size="small"
                      color="primary"
                    />
                  </Box>
                  
                  {saisieCommandeMilestone.description && (
                    <Alert severity="info" sx={{ mt: 2 }}>
                      <Typography variant="body2">
                        {saisieCommandeMilestone.description}
                      </Typography>
                    </Alert>
                  )}
                </Box>
                
                {saisieCommandeMilestone.statut !== 'VALIDE' && canValidateSaisieCommande() && (
                  <Box display="flex" flexDirection="column" gap={1}>
                    <Button
                      variant="contained"
                      color="primary"
                      onClick={() => setSaisieCommandeDialogOpen(true)}
                      startIcon={<CheckCircle />}
                      size="large"
                    >
                      Valider la Saisie
                    </Button>
                  </Box>
                )}
              </Box>
              
              {/* Show validation info if already validated */}
              {saisieCommandeMilestone.statut === 'VALIDE' && saisieCommandeMilestone.valideParNom && (
                <Alert severity="success" sx={{ mt: 2 }}>
                  <Typography variant="body2">
                    ✅ Validé par {saisieCommandeMilestone.valideParNom} 
                    {saisieCommandeMilestone.dateValidation && (
                      ` le ${new Date(saisieCommandeMilestone.dateValidation).toLocaleDateString('fr-FR')}`
                    )}
                  </Typography>
                  {saisieCommandeMilestone.commentaires && (
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      <strong>Commentaire:</strong> {saisieCommandeMilestone.commentaires}
                    </Typography>
                  )}
                </Alert>
              )}
            </CardContent>
          </Card>
        )}

        <Grid container spacing={3}>
          {/* Main Content */}
          <Grid item xs={12} md={8}>
            {/* General Information */}
            <Paper sx={{ p: 3, mb: 3 }}>
              <Typography variant="h6" gutterBottom fontWeight="bold">
                Informations générales
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Référence</Typography>
                  {isEditing ? (
                    <TextField
                      fullWidth
                      size="small"
                      value={editForm.referenceProjet || ''}
                      onChange={(e) => handleInputChange('referenceProjet', e.target.value)}
                    />
                  ) : (
                    <Typography variant="body1" fontWeight="bold">{project.referenceProjet}</Typography>
                  )}
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Client</Typography>
                  {isEditing ? (
                    <TextField
                      fullWidth
                      size="small"
                      value={editForm.clientNom || ''}
                      onChange={(e) => handleInputChange('clientNom', e.target.value)}
                    />
                  ) : (
                    <Typography variant="body1" fontWeight="bold">{project.clientNom}</Typography>
                  )}
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Chef de projet</Typography>
                  {isEditing ? (
                    <TextField
                      fullWidth
                      size="small"
                      value={editForm.chefProjetNom || ''}
                      onChange={(e) => handleInputChange('chefProjetNom', e.target.value)}
                    />
                  ) : (
                    <Typography variant="body1" fontWeight="bold">
                      {project.chefProjetNom || 'Non assigné'}
                    </Typography>
                  )}
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Statut</Typography>
                  <Chip 
                    label={project.statut} 
                    color={
                      project.statut === 'TERMINE' ? 'success' :
                      project.statut === 'EN_COURS' ? 'primary' :
                      project.statut === 'BLOQUE' ? 'error' : 'default'
                    } 
                    size="small" 
                  />
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="body2" color="text.secondary">Description</Typography>
                  {isEditing ? (
                    <TextField
                      fullWidth
                      multiline
                      rows={3}
                      value={editForm.description || ''}
                      onChange={(e) => handleInputChange('description', e.target.value)}
                    />
                  ) : (
                    <Typography variant="body1">
                      {project.description || 'Aucune description'}
                    </Typography>
                  )}
                </Grid>
              </Grid>
            </Paper>

            {/* Tabs */}
            <Paper sx={{ p: 3 }}>
              <Tabs value={tabValue} onChange={(e, v) => setTabValue(v)}>
                <Tab label={`Jalons (${jalons.length})`} />
                <Tab label="Nomenclatures" />
                <Tab label="Commandes" />
                <Tab label="Documents" />
              </Tabs>

              {/* Jalons Tab */}
              {tabValue === 0 && (
                <Box sx={{ mt: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    Progression du projet - {jalons.length} jalons
                  </Typography>
                  
                  {jalons.length === 0 ? (
                    <Alert severity="info">
                      Aucun jalon trouvé pour ce projet.
                    </Alert>
                  ) : (
                    <Stepper orientation="vertical">
                      {jalons.map((jalon) => (
                        <Step key={jalon.id} completed={jalon.statut === 'VALIDE'} active={jalon.statut === 'EN_COURS'}>
                          <StepLabel
                            StepIconComponent={() => getJalonIcon(jalon.statut)}
                          >
                            <Box display="flex" alignItems="flex-start" justifyContent="space-between" flexWrap="wrap" gap={2}>
                              <Box flex="1">
                                <Typography variant="subtitle1" fontWeight="bold">
                                  {jalon.nom}
                                </Typography>
                                
                                {/* Assignment Info */}
                                {jalon.assignedUserName && (
                                  <Box display="flex" alignItems="center" gap={1} mt={0.5}>
                                    <Tooltip title={`Assigné à: ${jalon.assignedUserName}`}>
                                      <Badge
                                        color={isUserAssigned(jalon) ? "success" : "default"}
                                        variant="dot"
                                      >
                                        <Avatar sx={{ width: 24, height: 24, fontSize: '0.7rem' }}>
                                          {jalon.assignedUserName.split(' ').map(n => n[0]).join('')}
                                        </Avatar>
                                      </Badge>
                                    </Tooltip>
                                    <Typography variant="body2" color="text.secondary">
                                      {jalon.assignedUserName}
                                    </Typography>
                                    {jalon.dueDate && (
                                      <Chip 
                                        label={`Échéance: ${new Date(jalon.dueDate).toLocaleDateString('fr-FR')}`}
                                        size="small"
                                        variant="outlined"
                                        color={new Date(jalon.dueDate) < new Date() ? 'error' : 'default'}
                                      />
                                    )}
                                  </Box>
                                )}
                              </Box>
                              
                              {/* Action buttons */}
                              <Box display="flex" gap={1} flexWrap="wrap">
                                {/* Validation button - only show for EN_COURS milestones */}
                                {shouldShowValidationButton(jalon) && (
                                  <Button
                                    variant="contained"
                                    size="small"
                                    startIcon={<CheckCircle />}
                                    onClick={() => handleUpdateMilestoneStatus(jalon.id, 'VALIDE')}
                                    color="success"
                                  >
                                    Valider
                                  </Button>
                                )}
                                
                                {/* Submit for validation - for assigned users when milestone is TERMINE */}
                                {jalon.statut === 'TERMINE' && isUserAssigned(jalon) && (
                                  <Button
                                    variant="outlined"
                                    size="small"
                                    startIcon={<CheckCircleOutline />}
                                    onClick={() => {
                                      setSelectedJalon(jalon);
                                      setValidationDialogOpen(true);
                                    }}
                                  >
                                    Soumettre validation
                                  </Button>
                                )}
                                
                                {/* Validate/Reject - for Chef de Projet/Admin when milestone is EN_VALIDATION */}
                                {jalon.statut === 'EN_VALIDATION' && canUserValidate(jalon) && (
                                  <>
                                    <Button
                                      variant="contained"
                                      size="small"
                                      startIcon={<CheckCircle />}
                                      onClick={() => handleValidateJalon(jalon.id, true)}
                                      color="success"
                                    >
                                      Valider
                                    </Button>
                                    <Button
                                      variant="outlined"
                                      size="small"
                                      startIcon={<Block />}
                                      onClick={() => handleValidateJalon(jalon.id, false)}
                                      color="error"
                                    >
                                      Rejeter
                                    </Button>
                                  </>
                                )}
                                
                                {/* Start button - for assigned users when milestone is NON_DEMARRE */}
                                {jalon.statut === 'NON_DEMARRE' && isUserAssigned(jalon) && (
                                  <Button
                                    variant="outlined"
                                    size="small"
                                    onClick={() => handleUpdateMilestoneStatus(jalon.id, 'EN_COURS')}
                                  >
                                    Démarrer
                                  </Button>
                                )}

                                {/* Admin actions menu */}
                                {isAdmin() && (
                                  <Box>
                                    <Tooltip title="Actions Admin">
                                      <IconButton
                                        size="small"
                                        onClick={(e) => {
                                          setAdminMenuAnchor(e.currentTarget);
                                          setSelectedJalonForAdmin(jalon);
                                        }}
                                      >
                                        <MoreVert />
                                      </IconButton>
                                    </Tooltip>
                                  </Box>
                                )}
                              </Box>
                            </Box>
                          </StepLabel>
                          <StepContent>
                            <Typography variant="body2" color="text.secondary">
                              {jalon.description || 'Aucune description'}
                            </Typography>
                            <Box sx={{ mt: 1 }} display="flex" gap={1} flexWrap="wrap" alignItems="center">
                              <Chip 
                                label={jalon.statut} 
                                color={getJalonColor(jalon.statut)} 
                                size="small" 
                              />
                              {jalon.dateDebut && (
                                <Chip 
                                  label={`Début: ${new Date(jalon.dateDebut).toLocaleDateString('fr-FR')}`}
                                  variant="outlined"
                                  size="small"
                                />
                              )}
                              {jalon.dateFin && (
                                <Chip 
                                  label={`Fin: ${new Date(jalon.dateFin).toLocaleDateString('fr-FR')}`}
                                  variant="outlined"
                                  size="small"
                                />
                              )}
                              {jalon.valideParNom && (
                                <Chip 
                                  icon={<CheckCircle />}
                                  label={`Validé par: ${jalon.valideParNom}`}
                                  color="success"
                                  variant="outlined"
                                  size="small"
                                />
                              )}
                              {jalon.soumisParNom && (
                                <Chip 
                                  label={`Soumis par: ${jalon.soumisParNom}`}
                                  variant="outlined"
                                  size="small"
                                />
                              )}
                            </Box>
                            {jalon.commentaires && (
                              <Alert severity="info" sx={{ mt: 1 }}>
                                <Typography variant="body2">
                                  {jalon.commentaires}
                                </Typography>
                              </Alert>
                            )}
                            {jalon.validationComment && (
                              <Alert severity="warning" sx={{ mt: 1 }}>
                                <Typography variant="body2">
                                  Commentaire de validation: {jalon.validationComment}
                                </Typography>
                              </Alert>
                            )}
                          </StepContent>
                        </Step>
                      ))}
                    </Stepper>
                  )}
                </Box>
              )}

              {/* Other Tabs */}
              {tabValue === 1 && (
                <Box sx={{ mt: 3 }}>
                  <Typography>Nomenclatures du projet</Typography>
                  <Alert severity="info">
                    Fonctionnalité en cours de développement
                  </Alert>
                </Box>
              )}
              
              {tabValue === 2 && (
                <Box sx={{ mt: 3 }}>
                  <Typography>Bons de commande</Typography>
                  <Alert severity="info">
                    Fonctionnalité en cours de développement
                  </Alert>
                </Box>
              )}
              
              {tabValue === 3 && (
                <Box sx={{ mt: 3 }}>
                  <Typography>Documents du projet</Typography>
                  <Alert severity="info">
                    Fonctionnalité en cours de développement
                  </Alert>
                </Box>
              )}
            </Paper>
          </Grid>

          {/* Sidebar */}
          <Grid item xs={12} md={4}>
            {/* Progress Card */}
            <Card sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>Progression globale</Typography>
                <Box display="flex" alignItems="center" gap={2}>
                  <LinearProgress
                    variant="determinate"
                    value={project.progressionPourcentage || 0}
                    sx={{ flex: 1, height: 10, borderRadius: 5 }}
                  />
                  <Typography variant="h6" color="primary">
                    {project.progressionPourcentage || 0}%
                  </Typography>
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                  {jalons.filter(j => j.statut === 'VALIDE').length} jalons sur {jalons.length} validés
                </Typography>
              </CardContent>
            </Card>

            {/* Dates Card */}
            <Card sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>Dates clés</Typography>
                <List dense>
                  <ListItem>
                    <ListItemText
                      primary="Date de création"
                      secondary={project.dateCreation ? new Date(project.dateCreation).toLocaleDateString('fr-FR') : 'Non définie'}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText
                      primary="Début prévu"
                      secondary={project.dateDebutPrevue ? new Date(project.dateDebutPrevue).toLocaleDateString('fr-FR') : 'Non définie'}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText
                      primary="Fin prévue"
                      secondary={project.dateFinPrevue ? new Date(project.dateFinPrevue).toLocaleDateString('fr-FR') : 'Non définie'}
                    />
                  </ListItem>
                  {project.dateFinReelle && (
                    <ListItem>
                      <ListItemText
                        primary="Fin réelle"
                        secondary={new Date(project.dateFinReelle).toLocaleDateString('fr-FR')}
                      />
                    </ListItem>
                  )}
                </List>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Save Confirmation Dialog */}
        <Dialog open={saveDialogOpen} onClose={() => setSaveDialogOpen(false)}>
          <DialogTitle>Confirmer la modification</DialogTitle>
          <DialogContent>
            <Typography>
              Êtes-vous sûr de vouloir enregistrer les modifications apportées au projet?
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setSaveDialogOpen(false)}>Annuler</Button>
            <Button onClick={handleSave} variant="contained" color="primary">
              Enregistrer
            </Button>
          </DialogActions>
        </Dialog>

        {/* Validation Dialog */}
        <Dialog open={validationDialogOpen} onClose={() => setValidationDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>
            {selectedJalon && `Soumettre le jalon "${selectedJalon.nom}" pour validation`}
          </DialogTitle>
          <DialogContent>
            {selectedJalon && (
              <>
                <Typography gutterBottom>
                  Vous êtes sur le point de soumettre ce jalon pour validation par le chef de projet.
                </Typography>

                <TextField
                  fullWidth
                  multiline
                  rows={4}
                  label="Commentaires (optionnel)"
                  value={validationComment}
                  onChange={(e) => setValidationComment(e.target.value)}
                  sx={{ mt: 2 }}
                  placeholder="Décrivez le travail accompli ou toute information importante..."
                />
              </>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => {
              setValidationDialogOpen(false);
              setValidationComment('');
              setSelectedJalon(null);
            }}>
              Annuler
            </Button>
            <Button 
              onClick={handleSubmitForValidation}
              variant="contained"
              color="primary"
            >
              Soumettre pour validation
            </Button>
          </DialogActions>
        </Dialog>

        {/* Saisie de Commande Validation Dialog */}
        <Dialog 
          open={saisieCommandeDialogOpen} 
          onClose={() => setSaisieCommandeDialogOpen(false)} 
          maxWidth="sm" 
          fullWidth
        >
          <DialogTitle>
            <Box display="flex" alignItems="center" gap={1}>
              <CheckCircle color="primary" />
              Valider la Saisie de Commande
            </Box>
          </DialogTitle>
          <DialogContent>
            <Typography variant="body1" paragraph>
              Vous êtes sur le point de valider le jalon <strong>"Saisie de commande"</strong>. 
              Cette action confirme que toutes les informations client, références et types de projet 
              ont été correctement saisies.
            </Typography>
            
            <Alert severity="info" sx={{ mb: 2 }}>
              <Typography variant="body2">
                Une fois validé, le processus pourra passer aux étapes suivantes.
              </Typography>
            </Alert>

            <TextField
              fullWidth
              multiline
              rows={3}
              label="Commentaires de validation (optionnel)"
              value={saisieCommandeComment}
              onChange={(e) => setSaisieCommandeComment(e.target.value)}
              placeholder="Ajoutez un commentaire si nécessaire..."
              sx={{ mt: 1 }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => {
              setSaisieCommandeDialogOpen(false);
              setSaisieCommandeComment('');
            }}>
              Annuler
            </Button>
            <Button 
              onClick={handleValidateSaisieCommande}
              variant="contained"
              color="primary"
              startIcon={<CheckCircle />}
            >
              Confirmer la Validation
            </Button>
          </DialogActions>
        </Dialog>

        {/* Admin Actions Menu */}
        <Menu
          anchorEl={adminMenuAnchor}
          open={Boolean(adminMenuAnchor)}
          onClose={() => setAdminMenuAnchor(null)}
        >
          <MenuItem 
            onClick={() => {
              setAdminMenuAnchor(null);
              handleAdminValidate(selectedJalonForAdmin, true);
            }}
          >
            <CheckCircle color="success" sx={{ mr: 1 }} />
            Valider ce jalon (Admin)
          </MenuItem>
          <MenuItem 
            onClick={() => {
              setAdminMenuAnchor(null);
              handleAdminValidate(selectedJalonForAdmin, false);
            }}
          >
            <Block color="error" sx={{ mr: 1 }} />
            Rejeter ce jalon (Admin)
          </MenuItem>
          <MenuItem 
            onClick={() => {
              setAdminMenuAnchor(null);
              handleAdminStatusUpdate(selectedJalonForAdmin, 'EN_COURS');
            }}
          >
            <PlayArrow color="primary" sx={{ mr: 1 }} />
            Marquer comme En Cours (Admin)
          </MenuItem>
          <MenuItem 
            onClick={() => {
              setAdminMenuAnchor(null);
              handleAdminStatusUpdate(selectedJalonForAdmin, 'TERMINE');
            }}
          >
            <CheckCircleOutline color="info" sx={{ mr: 1 }} />
            Marquer comme Terminé (Admin)
          </MenuItem>
          <MenuItem 
            onClick={() => {
              setAdminMenuAnchor(null);
              handleAdminStatusUpdate(selectedJalonForAdmin, 'NON_DEMARRE');
            }}
          >
            <Schedule color="disabled" sx={{ mr: 1 }} />
            Marquer comme Non Démarré (Admin)
          </MenuItem>
        </Menu>
      </motion.div>
    </Container>
  );
}

export default ProjectDetail;