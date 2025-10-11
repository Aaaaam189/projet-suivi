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
  Grid,
  Chip,
  Avatar,
  Card,
  CardContent,
  CardActions,
  CircularProgress,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  LinearProgress,
  Tooltip,
  Checkbox,
  FormControlLabel,
  Tabs,
  Tab,
  Badge,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import {
  Search,
  Refresh,
  PlayArrow,
  Done,
  Factory,
  Edit,
  Visibility,
  CheckCircle,
  Close,
  Build,
  Warning,
  Error,
  Schedule,
  Pause,
  Assignment,
  VerifiedUser,
  ReportProblem,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useSnackbar } from 'notistack';
import { useSelector } from 'react-redux';
import dataService from '../../services/dataService';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

function Production() {
  const { enqueueSnackbar } = useSnackbar();
  const currentUser = useSelector((state) => state.auth.user);

  const [productions, setProductions] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [activeTab, setActiveTab] = useState(0);
  const [selectedProduction, setSelectedProduction] = useState(null);
  const [detailDialog, setDetailDialog] = useState(false);
  const [editDialog, setEditDialog] = useState(false);
  const [startDialog, setStartDialog] = useState(false);
  const [problemDialog, setProblemDialog] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [problemDescription, setProblemDescription] = useState('');

  // SIMPLIFIED: Removed ligneProduction and responsableProduction
  const [startData, setStartData] = useState({
    dateFinPrevue: '',
    notes: '',
  });

  // SIMPLIFIED: Removed ligneProduction and responsableProduction
  const [updateData, setUpdateData] = useState({
    statut: '',
    progressionPourcentage: 0,
    notes: '',
    dateFinPrevue: '',
  });

  const [eligibleProjects, setEligibleProjects] = useState([]);

  // Complete status mapping
  const statutMap = {
    NON_DEMARRE: { label: 'Non démarré', color: 'default', icon: <Schedule /> },
    EN_PREPARATION: { label: 'En préparation', color: 'info', icon: <Assignment /> },
    EN_COURS: { label: 'En cours', color: 'primary', icon: <Build /> },
    EN_PAUSE: { label: 'En pause', color: 'warning', icon: <Pause /> },
    TERMINE: { label: 'Terminé', color: 'success', icon: <Done /> },
    CONTROLE_QUALITE: { label: 'Contrôle qualité', color: 'info', icon: <VerifiedUser /> },
    VALIDE: { label: 'Validé', color: 'success', icon: <CheckCircle /> },
    PROBLEME: { label: 'Problème', color: 'error', icon: <Error /> },
  };

  const statusOptions = Object.entries(statutMap).map(([key, val]) => ({
    value: key,
    label: val.label,
    color: val.color,
    icon: val.icon,
  }));

  const tabs = [
    { label: 'Toutes', value: 'all', count: 0 },
    { label: 'En cours', value: 'EN_COURS', count: 0 },
    { label: 'Terminées', value: 'TERMINE', count: 0 },
    { label: 'Problèmes', value: 'PROBLEME', count: 0 },
    { label: 'En retard', value: 'overdue', count: 0 },
  ];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [productionsData, projectsData] = await Promise.all([
        dataService.production.getAllProductions(),
        dataService.getAllProjects(),
      ]);
      
      setProductions(Array.isArray(productionsData) ? productionsData : []);
      setProjects(Array.isArray(projectsData) ? projectsData : []);

      // Load project milestones to determine eligible projects
      const projectsWithMilestones = await loadProjectsWithMilestones(projectsData, productionsData);
      setEligibleProjects(projectsWithMilestones);
    } catch (error) {
      enqueueSnackbar('Erreur lors du chargement des données', { variant: 'error' });
      console.error('Error loading data:', error);
      setProductions([]);
      setProjects([]);
      setEligibleProjects([]);
    } finally {
      setLoading(false);
    }
  };

  const loadProjectsWithMilestones = async (projectsData, currentProductions = productions) => {
    const projectsWithMilestones = [];
    
    for (const project of projectsData) {
      try {
        const milestones = await dataService.getProjectMilestones(project.id);
        const productionMilestone = milestones.find(m => m.type === 'PRODUCTION');
        
        // Check if project already has production using the provided currentProductions
        const hasProduction = currentProductions.find(p => p.projetId === project.id);
        
        // A project is eligible if:
        // 1. It has a PRODUCTION milestone that is EN_COURS
        // 2. It doesn't already have a production record
        if (productionMilestone && !hasProduction) {
          projectsWithMilestones.push({
            ...project,
            productionMilestone,
            isEligible: productionMilestone.statut === 'EN_COURS'
          });
        } else {
          projectsWithMilestones.push({
            ...project,
            isEligible: false
          });
        }
      } catch (error) {
        console.error(`Error loading milestones for project ${project.id}:`, error);
        projectsWithMilestones.push({
          ...project,
          isEligible: false
        });
      }
    }
    
    return projectsWithMilestones;
  };

  const getEligibleProjectsForProduction = () => {
    return eligibleProjects.filter(project => project.isEligible);
  };

  const handleStartProductionClick = (project) => {
    setSelectedProject(project);
    // SIMPLIFIED: Only essential fields
    setStartData({
      dateFinPrevue: '',
      notes: '',
    });
    setStartDialog(true);
  };

  const handleStartProduction = async () => {
    if (!selectedProject) return;

    try {
      await dataService.production.startProduction(selectedProject.id, startData);
      enqueueSnackbar('Production démarrée avec succès', { variant: 'success' });
      setStartDialog(false);
      setSelectedProject(null);
      await loadData();
    } catch (error) {
      console.error('Error starting production:', error);
      const errorMessage = error.response?.data?.message || 'Erreur lors du démarrage de la production';
      enqueueSnackbar(errorMessage, { variant: 'error' });
    }
  };

  const handleCheckboxChange = async (production, newStatus) => {
    try {
      await dataService.production.updateProductionStatutSimple(production.projetId, newStatus);
      enqueueSnackbar(`Statut mis à jour: ${statutMap[newStatus].label}`, { variant: 'success' });
      await loadData();
    } catch (error) {
      console.error('Error updating production status:', error);
      enqueueSnackbar('Erreur lors de la mise à jour du statut', { variant: 'error' });
    }
  };

  const handleReportProblem = (production) => {
    setSelectedProduction(production);
    setProblemDescription('');
    setProblemDialog(true);
  };

  const handleConfirmProblem = async () => {
    if (!selectedProduction) return;

    try {
      await dataService.production.markAsProblem(selectedProduction.projetId, problemDescription);
      enqueueSnackbar('Problème signalé avec succès', { variant: 'warning' });
      setProblemDialog(false);
      setSelectedProduction(null);
      setProblemDescription('');
      await loadData();
    } catch (error) {
      console.error('Error reporting problem:', error);
      enqueueSnackbar('Erreur lors du signalement du problème', { variant: 'error' });
    }
  };

  const handleEdit = (production) => {
    setSelectedProduction(production);
    // SIMPLIFIED: Only essential fields
    setUpdateData({
      statut: production.statut,
      progressionPourcentage: production.progressionPourcentage || 0,
      notes: production.notes || '',
      dateFinPrevue: production.dateFinPrevue ? format(new Date(production.dateFinPrevue), 'yyyy-MM-dd') : '',
    });
    setEditDialog(true);
  };

  const handleUpdateProduction = async () => {
    if (!selectedProduction) return;

    try {
      await dataService.production.updateProductionStatus(
        selectedProduction.projetId, 
        updateData
      );
      enqueueSnackbar('Production mise à jour avec succès', { variant: 'success' });
      setEditDialog(false);
      setSelectedProduction(null);
      await loadData();
    } catch (error) {
      console.error('Error updating production:', error);
      enqueueSnackbar('Erreur lors de la mise à jour', { variant: 'error' });
    }
  };

  const handleViewDetails = (production) => {
    setSelectedProduction(production);
    setDetailDialog(true);
  };

  const handleRefresh = () => loadData();

  const canStart = () => {
    return currentUser?.role === 'ROLE_RESPONSABLE_PRODUCTION' || currentUser?.role === 'ROLE_ADMIN';
  };

  const canUpdate = () => {
    return ['ROLE_RESPONSABLE_PRODUCTION', 'ROLE_ADMIN'].includes(currentUser?.role);
  };

  const normalizeDisplayName = (p) => p?.projetNom || p?.projetReference || `Projet #${p?.projetId}`;

  // Filter productions based on active tab and search
  const filteredProductions = productions.filter((p) => {
    const matchesSearch = !searchTerm || 
      normalizeDisplayName(p).toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.projetReference || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesTab = activeTab === 0 || 
                     (activeTab === 1 && p.statut === 'EN_COURS') ||
                     (activeTab === 2 && p.statut === 'TERMINE') ||
                     (activeTab === 3 && p.statut === 'PROBLEME') ||
                     (activeTab === 4 && p.enRetard);

    const matchesStatus = !filterStatus || p.statut === filterStatus;

    return matchesSearch && matchesTab && matchesStatus;
  });

  // Update tab counts
  useEffect(() => {
    if (productions.length > 0) {
      tabs[0].count = productions.length;
      tabs[1].count = productions.filter(p => p.statut === 'EN_COURS').length;
      tabs[2].count = productions.filter(p => p.statut === 'TERMINE').length;
      tabs[3].count = productions.filter(p => p.statut === 'PROBLEME').length;
      tabs[4].count = productions.filter(p => p.enRetard).length;
    }
  }, [productions]);

  const eligibleProjectsForProduction = getEligibleProjectsForProduction();

  const isOverdue = (production) => {
    return production.enRetard || 
           (production.dateFinPrevue && 
            new Date(production.dateFinPrevue) < new Date() && 
            production.statut !== 'TERMINE' && 
            production.statut !== 'PROBLEME');
  };

  const columns = [
    { 
      field: 'projetReference', 
      headerName: 'Référence', 
      width: 140,
      renderCell: (params) => (
        <Typography variant="body2" fontWeight="medium">
          {params.value}
        </Typography>
      )
    },
    { 
      field: 'projetNom', 
      headerName: 'Projet', 
      flex: 1,
      renderCell: (params) => normalizeDisplayName(params.row)
    },
    { 
      field: 'statut', 
      headerName: 'Statut', 
      width: 160, 
      renderCell: (params) => {
        const statutInfo = statutMap[params.value] || statutMap.NON_DEMARRE;
        const isOverdueProd = isOverdue(params.row);
        
        return (
          <Box display="flex" alignItems="center" gap={1}>
            <Chip 
              icon={statutInfo.icon} 
              label={statutInfo.label} 
              color={isOverdueProd ? 'error' : statutInfo.color}
              size="small" 
              variant="outlined"
            />
            {isOverdueProd && <Warning color="error" fontSize="small" />}
          </Box>
        );
      }
    },
    { 
      field: 'progressionPourcentage', 
      headerName: 'Progression', 
      width: 140,
      renderCell: (params) => (
        <Box sx={{ width: '100%', display: 'flex', alignItems: 'center', gap: 1 }}>
          <LinearProgress 
            variant="determinate" 
            value={params.value || 0} 
            sx={{ flexGrow: 1, height: 8, borderRadius: 4 }}
            color={
              params.value >= 90 ? 'success' :
              params.value >= 50 ? 'primary' : 'warning'
            }
          />
          <Typography variant="body2" sx={{ minWidth: 35 }}>
            {params.value || 0}%
          </Typography>
        </Box>
      )
    },
    { 
      field: 'dateFinPrevue', 
      headerName: 'Échéance', 
      width: 130,
      renderCell: (params) => {
        if (!params.value) return '-';
        const isOverdueProd = isOverdue(params.row);
        return (
          <Typography 
            variant="body2" 
            color={isOverdueProd ? 'error' : 'text.primary'}
            fontWeight={isOverdueProd ? 'bold' : 'normal'}
          >
            {format(new Date(params.value), 'dd/MM/yy')}
          </Typography>
        );
      }
    },
    { 
      field: 'actions', 
      headerName: 'Actions', 
      width: 200, 
      sortable: false, 
      renderCell: (params) => {
        const production = params.row;
        return (
          <Box>
            <Tooltip title="Voir détails">
              <IconButton size="small" onClick={() => handleViewDetails(production)}>
                <Visibility fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Modifier">
              <IconButton 
                size="small" 
                onClick={() => handleEdit(production)}
                disabled={!canUpdate()}
              >
                <Edit fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Signaler problème">
              <IconButton 
                size="small" 
                color="warning"
                onClick={() => handleReportProblem(production)}
                disabled={!canUpdate() || production.statut === 'PROBLEME'}
              >
                <ReportProblem fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        );
      }
    },
  ];

  if (loading) {
    return (
      <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress />
          <Typography sx={{ ml: 2 }}>Chargement des productions...</Typography>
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
          <Box>
            <Typography variant="h4" fontWeight="bold" gutterBottom>
              Gestion de Production
            </Typography>
            <Typography variant="subtitle1" color="text.secondary">
              Suivi et gestion des productions avec statut dynamique
            </Typography>
          </Box>
          <Box display="flex" alignItems="center" gap={1}>
            <Tooltip title="Actualiser">
              <IconButton onClick={handleRefresh}>
                <Refresh />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>

        {/* Stats Cards */}
        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={2}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography color="text.secondary" gutterBottom variant="body2">
                      Total
                    </Typography>
                    <Typography variant="h6">
                      {productions.length}
                    </Typography>
                  </Box>
                  <Factory color="primary" />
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
                      En Cours
                    </Typography>
                    <Typography variant="h6">
                      {productions.filter(p => p.statut === 'EN_COURS').length}
                    </Typography>
                  </Box>
                  <Build color="primary" />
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
                      Terminés
                    </Typography>
                    <Typography variant="h6">
                      {productions.filter(p => p.statut === 'TERMINE').length}
                    </Typography>
                  </Box>
                  <Done color="success" />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <Card>
              <CardContent sx={{ position: 'relative' }}>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography color="text.secondary" gutterBottom variant="body2">
                      Problèmes
                    </Typography>
                    <Typography variant="h6">
                      {productions.filter(p => p.statut === 'PROBLEME').length}
                    </Typography>
                  </Box>
                  <Error color="error" />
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
                      En Retard
                    </Typography>
                    <Typography variant="h6" color="error">
                      {productions.filter(p => isOverdue(p)).length}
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
                      Prêts à Démarrer
                    </Typography>
                    <Typography variant="h6">
                      {eligibleProjectsForProduction.length}
                    </Typography>
                  </Box>
                  <CheckCircle color="success" />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Tabs */}
        <Paper sx={{ mb: 2 }}>
          <Tabs 
            value={activeTab} 
            onChange={(e, newValue) => setActiveTab(newValue)}
            variant="scrollable"
            scrollButtons="auto"
          >
            {tabs.map((tab, index) => (
              <Tab 
                key={tab.value}
                label={
                  <Badge badgeContent={tab.count} color={
                    index === 3 ? "error" : 
                    index === 4 ? "warning" : "primary"
                  }>
                    {tab.label}
                  </Badge>
                } 
              />
            ))}
          </Tabs>
        </Paper>

        {/* Search & Filter */}
        <Paper sx={{ p: 2, mb: 3 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                variant="outlined"
                placeholder="Rechercher par projet ou référence..."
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
                <InputLabel>Filtrer par statut</InputLabel>
                <Select
                  value={filterStatus}
                  label="Filtrer par statut"
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <MenuItem value="">Tous les statuts</MenuItem>
                  {statusOptions.map((status) => (
                    <MenuItem key={status.value} value={status.value}>
                      <Box display="flex" alignItems="center" gap={1}>
                        {status.icon}
                        {status.label}
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={2}>
              <Button
                fullWidth
                variant="outlined"
                onClick={() => {
                  setSearchTerm('');
                  setFilterStatus('');
                }}
              >
                Réinitialiser
              </Button>
            </Grid>
          </Grid>
        </Paper>

        {/* Active Productions */}
        {filteredProductions.length > 0 ? (
          <Grid container spacing={3}>
            {filteredProductions.map((production) => {
              const statutInfo = statutMap[production.statut] || statutMap.NON_DEMARRE;
              const isOverdueProd = isOverdue(production);
              
              return (
                <Grid item xs={12} sm={6} md={4} key={production.id}>
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    transition={{ type: 'spring', stiffness: 300 }}
                  >
                    <Card sx={{ 
                      border: isOverdueProd ? '2px solid' : '1px solid',
                      borderColor: isOverdueProd ? 'error.main' : 'divider'
                    }}>
                      <CardContent>
                        <Box display="flex" justifyContent="space-between" alignItems="start" mb={2}>
                          <Avatar sx={{ 
                            bgcolor: isOverdueProd ? 'error.main' : `${statutInfo.color}.main`, 
                            width: 56, height: 56 
                          }}>
                            {statutInfo.icon}
                          </Avatar>
                          <Box display="flex" flexDirection="column" alignItems="end" gap={1}>
                            <Chip 
                              label={statutInfo.label} 
                              color={isOverdueProd ? 'error' : statutInfo.color}
                              size="small" 
                              variant="outlined"
                            />
                            {isOverdueProd && (
                              <Chip 
                                label="En retard" 
                                color="error" 
                                size="small" 
                                variant="filled"
                                icon={<Warning />}
                              />
                            )}
                          </Box>
                        </Box>
                        
                        <Typography variant="h6" fontWeight="bold" gutterBottom>
                          {normalizeDisplayName(production)}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          Réf: {production.projetReference}
                        </Typography>

                        {/* Quick Status Checkboxes */}
                        <Box sx={{ mt: 2, mb: 2, p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
                          <Typography variant="body2" color="text.secondary" gutterBottom>
                            Statut rapide:
                          </Typography>
                          <FormControlLabel
                            control={
                              <Checkbox
                                checked={production.statut === 'EN_COURS'}
                                onChange={(e) => handleCheckboxChange(production, 'EN_COURS')}
                                color="primary"
                                disabled={!canUpdate()}
                              />
                            }
                            label="En cours"
                          />
                          <FormControlLabel
                            control={
                              <Checkbox
                                checked={production.statut === 'TERMINE'}
                                onChange={(e) => handleCheckboxChange(production, 'TERMINE')}
                                color="success"
                                disabled={!canUpdate()}
                              />
                            }
                            label="Terminé"
                          />
                        </Box>

                        <Box sx={{ mt: 2, mb: 2 }}>
                          <Typography variant="body2" color="text.secondary" gutterBottom>
                            Progression
                          </Typography>
                          <LinearProgress 
                            variant="determinate" 
                            value={production.progressionPourcentage || 0}
                            color={
                              production.progressionPourcentage >= 90 ? 'success' :
                              production.progressionPourcentage >= 50 ? 'primary' : 'warning'
                            }
                            sx={{ height: 8, borderRadius: 4 }}
                          />
                          <Typography variant="body2" align="right" sx={{ mt: 0.5 }}>
                            {production.progressionPourcentage || 0}%
                          </Typography>
                        </Box>

                        {production.dateFinPrevue && (
                          <Typography variant="caption" color={isOverdueProd ? 'error' : 'text.secondary'} display="block">
                            Échéance: {format(new Date(production.dateFinPrevue), 'dd/MM/yyyy')}
                            {isOverdueProd && ' ⚠️'}
                          </Typography>
                        )}
                        {production.lanceParNom && (
                          <Typography variant="caption" color="text.secondary" display="block">
                            Responsable: {production.lanceParNom}
                          </Typography>
                        )}
                        {production.dateLancement && (
                          <Typography variant="caption" color="text.secondary" display="block">
                            Lancé le: {format(new Date(production.dateLancement), 'dd/MM/yyyy')}
                          </Typography>
                        )}
                      </CardContent>
                      <CardActions>
                        <Button 
                          size="small" 
                          onClick={() => handleViewDetails(production)}
                          startIcon={<Visibility />}
                        >
                          Détails
                        </Button>
                        <Button 
                          size="small" 
                          onClick={() => handleEdit(production)}
                          disabled={!canUpdate()}
                          startIcon={<Edit />}
                        >
                          Modifier
                        </Button>
                        <Button 
                          size="small" 
                          color="warning"
                          onClick={() => handleReportProblem(production)}
                          disabled={!canUpdate() || production.statut === 'PROBLEME'}
                          startIcon={<ReportProblem />}
                        >
                          Problème
                        </Button>
                      </CardActions>
                    </Card>
                  </motion.div>
                </Grid>
              );
            })}
          </Grid>
        ) : (
          <Alert severity="info" sx={{ mb: 3 }}>
            {searchTerm || filterStatus || activeTab > 0
              ? 'Aucune production trouvée avec ces critères.' 
              : 'Aucune production active. Les productions démarrées apparaîtront ici.'
            }
          </Alert>
        )}

        {/* Start Production Section */}
        {eligibleProjectsForProduction.length > 0 && canStart() && (
          <Paper sx={{ p: 3, mt: 4 }}>
            <Typography variant="h6" gutterBottom color="success">
              Projets Prêts pour Production ({eligibleProjectsForProduction.length})
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Les projets suivants ont le jalon PRODUCTION en statut "EN_COURS" et sont prêts à démarrer la production.
            </Typography>
            
            <Grid container spacing={2}>
              {eligibleProjectsForProduction.map((project) => (
                <Grid item xs={12} sm={6} md={4} key={project.id}>
                  <Card variant="outlined" sx={{ borderColor: 'success.light' }}>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        {project.nomProjet}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" gutterBottom>
                        {project.referenceProjet}
                      </Typography>
                      <Box sx={{ mt: 1 }}>
                        <Chip 
                          label="Prêt pour production" 
                          color="success" 
                          size="small" 
                          sx={{ mb: 1 }}
                        />
                        <Typography variant="caption" display="block" color="text.secondary">
                          Jalon: {project.productionMilestone?.statut || 'Non défini'}
                        </Typography>
                      </Box>
                    </CardContent>
                    <CardActions>
                      <Button
                        size="small"
                        variant="contained"
                        color="success"
                        startIcon={<PlayArrow />}
                        onClick={() => handleStartProductionClick(project)}
                      >
                        Démarrer Production
                      </Button>
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Paper>
        )}

        {/* Start Production Dialog - SIMPLIFIED */}
        <Dialog open={startDialog} onClose={() => setStartDialog(false)} maxWidth="sm" fullWidth>
          <DialogTitle>
            Démarrer la Production
          </DialogTitle>
          <DialogContent>
            {selectedProject && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="h6" gutterBottom>
                  {selectedProject.nomProjet}
                </Typography>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  {selectedProject.referenceProjet}
                </Typography>
                
                <Alert severity="info" sx={{ mb: 2 }}>
                  Vous serez automatiquement désigné comme responsable de cette production.
                </Alert>
                
                <Grid container spacing={2} sx={{ mt: 1 }}>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      type="date"
                      label="Date de fin prévue *"
                      value={startData.dateFinPrevue}
                      onChange={(e) => setStartData(prev => ({ ...prev, dateFinPrevue: e.target.value }))}
                      InputLabelProps={{ shrink: true }}
                      required
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      multiline
                      rows={3}
                      label="Notes (optionnel)"
                      value={startData.notes}
                      onChange={(e) => setStartData(prev => ({ ...prev, notes: e.target.value }))}
                      placeholder="Informations supplémentaires, remarques..."
                    />
                  </Grid>
                </Grid>
              </Box>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setStartDialog(false)}>Annuler</Button>
            <Button 
              variant="contained" 
              onClick={handleStartProduction}
              disabled={!startData.dateFinPrevue}
            >
              Démarrer Production
            </Button>
          </DialogActions>
        </Dialog>

        {/* Problem Reporting Dialog */}
        <Dialog open={problemDialog} onClose={() => setProblemDialog(false)} maxWidth="sm" fullWidth>
          <DialogTitle>
            <Box display="flex" alignItems="center" gap={1}>
              <ReportProblem color="warning" />
              Signaler un Problème
            </Box>
          </DialogTitle>
          <DialogContent>
            {selectedProduction && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="h6" gutterBottom>
                  {normalizeDisplayName(selectedProduction)}
                </Typography>
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  Décrivez le problème rencontré:
                </Typography>
                <TextField
                  fullWidth
                  multiline
                  rows={4}
                  value={problemDescription}
                  onChange={(e) => setProblemDescription(e.target.value)}
                  placeholder="Ex: Panne machine, retard livraison matériel, problème qualité..."
                  sx={{ mt: 2 }}
                />
              </Box>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setProblemDialog(false)}>Annuler</Button>
            <Button 
              variant="contained" 
              color="warning"
              onClick={handleConfirmProblem}
              disabled={!problemDescription.trim()}
            >
              Confirmer le Problème
            </Button>
          </DialogActions>
        </Dialog>

        {/* Edit Production Dialog - SIMPLIFIED */}
        <Dialog open={editDialog} onClose={() => setEditDialog(false)} maxWidth="sm" fullWidth>
          <DialogTitle>
            Modifier la Production
          </DialogTitle>
          <DialogContent>
            <Grid container spacing={2} sx={{ mt: 1 }}>
              <Grid item xs={12}>
                <FormControl fullWidth>
                  <InputLabel>Statut</InputLabel>
                  <Select
                    value={updateData.statut}
                    label="Statut"
                    onChange={(e) => setUpdateData(prev => ({ ...prev, statut: e.target.value }))}
                  >
                    {statusOptions.map((status) => (
                      <MenuItem key={status.value} value={status.value}>
                        <Box display="flex" alignItems="center" gap={1}>
                          {status.icon}
                          {status.label}
                        </Box>
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  type="number"
                  label="Progression (%)"
                  value={updateData.progressionPourcentage}
                  onChange={(e) => setUpdateData(prev => ({ 
                    ...prev, 
                    progressionPourcentage: parseInt(e.target.value) || 0 
                  }))}
                  inputProps={{ min: 0, max: 100 }}
                  disabled={updateData.statut === 'TERMINE'}
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  type="date"
                  label="Date Fin Prévue"
                  value={updateData.dateFinPrevue}
                  onChange={(e) => setUpdateData(prev => ({ 
                    ...prev, 
                    dateFinPrevue: e.target.value 
                  }))}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>

              {/* REMOVED: Ligne de Production field */}
              {/* REMOVED: Responsable Production field */}

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  label="Notes"
                  value={updateData.notes}
                  onChange={(e) => setUpdateData(prev => ({ 
                    ...prev, 
                    notes: e.target.value 
                  }))}
                />
              </Grid>
            </Grid>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEditDialog(false)}>Annuler</Button>
            <Button 
              variant="contained" 
              onClick={handleUpdateProduction}
              disabled={!updateData.statut}
            >
              Mettre à jour
            </Button>
          </DialogActions>
        </Dialog>

        {/* Production Details Dialog - SIMPLIFIED */}
        <Dialog 
          open={detailDialog} 
          onClose={() => setDetailDialog(false)} 
          maxWidth="md" 
          fullWidth
        >
          <DialogTitle>
            <Box display="flex" justifyContent="space-between" alignItems="center">
              <Typography variant="h6">
                Détails de la Production
              </Typography>
              <IconButton onClick={() => setDetailDialog(false)}>
                <Close />
              </IconButton>
            </Box>
          </DialogTitle>
          <DialogContent>
            {selectedProduction && (
              <Grid container spacing={3} sx={{ mt: 1 }}>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">Projet</Typography>
                  <Typography variant="body1" fontWeight="medium">
                    {normalizeDisplayName(selectedProduction)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {selectedProduction.projetReference}
                  </Typography>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">Statut Actuel</Typography>
                  <Box display="flex" alignItems="center" gap={1}>
                    <Chip 
                      label={statutMap[selectedProduction.statut]?.label} 
                      color={isOverdue(selectedProduction) ? 'error' : statutMap[selectedProduction.statut]?.color}
                      icon={statutMap[selectedProduction.statut]?.icon}
                    />
                    {isOverdue(selectedProduction) && (
                      <Chip label="En retard" color="error" size="small" />
                    )}
                  </Box>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">Progression</Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <LinearProgress 
                      variant="determinate" 
                      value={selectedProduction.progressionPourcentage || 0} 
                      sx={{ flexGrow: 1, height: 10, borderRadius: 5 }}
                    />
                    <Typography variant="body1">
                      {selectedProduction.progressionPourcentage || 0}%
                    </Typography>
                  </Box>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2" color="text.secondary">Date de Lancement</Typography>
                  <Typography>
                    {selectedProduction.dateLancement 
                      ? format(new Date(selectedProduction.dateLancement), 'dd/MM/yyyy HH:mm')
                      : '-'
                    }
                  </Typography>
                </Grid>

                {selectedProduction.dateFinPrevue && (
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="text.secondary">Date de Fin Prévue</Typography>
                    <Typography color={isOverdue(selectedProduction) ? 'error' : 'text.primary'}>
                      {format(new Date(selectedProduction.dateFinPrevue), 'dd/MM/yyyy')}
                      {isOverdue(selectedProduction) && ' ⚠️'}
                    </Typography>
                  </Grid>
                )}

                {selectedProduction.lanceParNom && (
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" color="text.secondary">Responsable</Typography>
                    <Typography>{selectedProduction.lanceParNom}</Typography>
                  </Grid>
                )}

                {/* REMOVED: Ligne de Production display */}
                {/* REMOVED: Responsable Production display */}

                {selectedProduction.notes && (
                  <Grid item xs={12}>
                    <Typography variant="subtitle2" color="text.secondary">Notes</Typography>
                    <Typography sx={{ whiteSpace: 'pre-wrap' }}>{selectedProduction.notes}</Typography>
                  </Grid>
                )}
              </Grid>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDetailDialog(false)}>Fermer</Button>
            {selectedProduction && canUpdate() && (
              <Button 
                variant="contained" 
                onClick={() => {
                  setDetailDialog(false);
                  handleEdit(selectedProduction);
                }}
              >
                Modifier
              </Button>
            )}
          </DialogActions>
        </Dialog>
      </motion.div>
    </Container>
  );
}

export default Production;