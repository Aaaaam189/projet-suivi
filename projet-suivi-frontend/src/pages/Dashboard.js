import React, { useEffect, useState } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  Chip,
  Button,
  TextField,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Grid,
  Alert,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Tabs,
  Tab,
  IconButton,
  Tooltip,
  Badge,
  LinearProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  Timeline,
  TimelineItem,
  TimelineSeparator,
  TimelineConnector,
  TimelineContent,
  TimelineDot,
  TimelineOppositeContent,
} from '@mui/lab';
import {
  CheckCircle,
  Warning,
  Error,
  Schedule,
  FilterList,
  Notifications,
  History,
  Flag,
  Circle,
  CalendarToday,
  Person,
  TrendingUp,
  Assignment,
  ShoppingCart,
  Inventory,
  Receipt,
  DesignServices,
  Build,
  LocalShipping,
  Lock,
} from '@mui/icons-material';
import { format, differenceInDays, isAfter, isBefore } from 'date-fns';
import dataService from '../services/dataService';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

// Project status colors
const STATUS_COLORS = {
  NOUVEAU: '#9C27B0',
  EN_COURS: '#2196F3',
  EN_ATTENTE: '#FF9800',
  TERMINE: '#4CAF50',
  ANNULE: '#F44336',
};

// Milestone status colors
const MILESTONE_COLORS = {
  NON_DEMARRE: '#FFC107',
  EN_COURS: '#2196F3',
  TERMINE: '#4CAF50',
  VALIDE: '#4CAF50',
  BLOQUE: '#F44336',
};

// The 7 mandatory milestones from cahier de charges
const MANDATORY_MILESTONES = [
  { 
    type: 'SAISIE_COMMANDE', 
    order: 1, 
    icon: ShoppingCart,
    roles: ['ROLE_CHEF_PROJET', 'ROLE_ADMIN']
  },
  { 
    type: 'SAISIE_NOMENCLATURE', 
    order: 2, 
    icon: Inventory,
    roles: ['ROLE_CHEF_PROJET', 'ROLE_ADMIN']
  },
  { 
    type: 'SAISIE_BONS_COMMANDE', 
    order: 3, 
    icon: Receipt,
    roles: ['ROLE_ACHETEUR', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN']
  },
  { 
    type: 'RECEPTION_ARTICLES', 
    order: 4, 
    icon: Inventory,
    roles: ['ROLE_LOGISTIQUE', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN']
  },
  { 
    type: 'PLANS_ARTICLES', 
    order: 5, 
    icon: DesignServices,
    roles: ['ROLE_RESPONSABLE_PRODUCTION', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN']
  },
  { 
    type: 'PRODUCTION', 
    order: 6, 
    icon: Build,
    roles: ['ROLE_RESPONSABLE_PRODUCTION', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN']
  },
  { 
    type: 'EXPEDITION', 
    order: 7, 
    icon: LocalShipping,
    roles: ['ROLE_LOGISTIQUE', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN']
  },
];

function Dashboard() {
  const navigate = useNavigate(); 
  const currentUser = useSelector((state) => state.auth.user);
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [activeTab, setActiveTab] = useState(0);
  const [selectedProject, setSelectedProject] = useState(null);
  const [showNotifications, setShowNotifications] = useState(false);
  
  // Filters
  const [filters, setFilters] = useState({
    client: 'all',
    status: 'all',
    dateRange: 'all',
  });
  
  // Filtered data
  const [filteredProjects, setFilteredProjects] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [projectHistory, setProjectHistory] = useState([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  useEffect(() => {
    if (dashboardData) {
      applyFilters();
      generateNotifications();
    }
  }, [dashboardData, filters]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const stats = await dataService.getDashboardStats();

      // Load all projects first
      let allProjects = [];
      try {
        allProjects = await dataService.getAllProjects();
      } catch (error) {
        allProjects = Array.isArray(stats.projetRecents) ? stats.projetRecents : [];
      }

      // For each project, load its milestones and ensure all 7 mandatory milestones exist
      const projectsWithMilestones = await Promise.all(
        allProjects.map(async (project) => {
          try {
            let milestones = await dataService.getProjectMilestones(project.id);
            
            // Ensure all 7 mandatory milestones exist
            const mandatoryMilestones = MANDATORY_MILESTONES.map(milestone => {
              const existing = milestones.find(m => m.type === milestone.type);
              return existing || {
                id: `temp-${milestone.type}-${project.id}`,
                type: milestone.type,
                nom: getMilestoneLabel(milestone.type),
                statut: 'NON_DEMARRE',
                ordre: milestone.order,
                description: getMilestoneDescription(milestone.type),
                canAccess: milestone.roles.includes(currentUser?.role)
              };
            });

            return {
              ...project,
              jalons: mandatoryMilestones,
              canAccess: checkUserProjectAccess(mandatoryMilestones, currentUser?.role)
            };
          } catch (error) {
            // Create default milestones if API fails
            const defaultMilestones = MANDATORY_MILESTONES.map(milestone => ({
              id: `temp-${milestone.type}-${project.id}`,
              type: milestone.type,
              nom: getMilestoneLabel(milestone.type),
              statut: 'NON_DEMARRE',
              ordre: milestone.order,
              description: getMilestoneDescription(milestone.type),
              canAccess: milestone.roles.includes(currentUser?.role)
            }));
            
            return {
              ...project,
              jalons: defaultMilestones,
              canAccess: checkUserProjectAccess(defaultMilestones, currentUser?.role)
            };
          }
        })
      );

      const processedData = {
        ...stats,
        projetRecents: projectsWithMilestones,
        jalonsAValider: Array.isArray(stats.jalonsAValider) ? stats.jalonsAValider : [],
        totalProjets: projectsWithMilestones.length || 0,
        projetsEnCours: projectsWithMilestones.filter(p => p.statut === 'EN_COURS').length || 0,
        projetsTermines: projectsWithMilestones.filter(p => p.statut === 'TERMINE').length || 0,
        projetsEnRetard: stats.projetsEnRetard || 0,
      };
      
      setDashboardData(processedData);
      
    } catch (error) {
      setDashboardData({
        totalProjets: 0,
        projetsEnCours: 0,
        projetsTermines: 0,
        projetsEnRetard: 0,
        projetRecents: [],
        jalonsAValider: [],
        commandesEnAttente: [],
        notificationsRecentes: []
      });
    } finally {
      setLoading(false);
    }
  };

  const getMilestoneLabel = (milestoneType) => {
    const labels = {
      'SAISIE_COMMANDE': 'Saisie de commande',
      'SAISIE_NOMENCLATURE': 'Saisie nomenclature',
      'SAISIE_BONS_COMMANDE': 'Saisie bons de commande',
      'RECEPTION_ARTICLES': 'Réception articles',
      'PLANS_ARTICLES': 'Plans articles',
      'PRODUCTION': 'Production',
      'EXPEDITION': 'Expédition',
    };
    return labels[milestoneType] || milestoneType;
  };

  const getMilestoneDescription = (milestoneType) => {
    const descriptions = {
      'SAISIE_COMMANDE': 'Saisie des informations de commande client',
      'SAISIE_NOMENCLATURE': 'Définition de la nomenclature du projet',
      'SAISIE_BONS_COMMANDE': 'Création des bons de commande fournisseurs',
      'RECEPTION_ARTICLES': 'Réception et contrôle des articles',
      'PLANS_ARTICLES': 'Création des plans de fabrication',
      'PRODUCTION': 'Fabrication et assemblage',
      'EXPEDITION': 'Préparation et expédition',
    };
    return descriptions[milestoneType] || '';
  };

  const checkUserProjectAccess = (milestones, userRole) => {
    // Admin and Chef de Projet always have access
    if (userRole === 'ROLE_ADMIN' || userRole === 'ROLE_CHEF_PROJET') {
      return true;
    }

    // Find the current active milestone (first milestone that is EN_COURS or the first NON_DEMARRE after last completed)
    const completedMilestones = milestones.filter(m => m.statut === 'VALIDE' || m.statut === 'TERMINE');
    const nextMilestone = milestones.find(m => m.statut === 'EN_COURS') || 
                         milestones.find(m => m.statut === 'NON_DEMARRE' && m.ordre === completedMilestones.length + 1);

    if (!nextMilestone) return false;

    // Check if user's role matches the required roles for the next milestone
    const milestoneConfig = MANDATORY_MILESTONES.find(m => m.type === nextMilestone.type);
    return milestoneConfig?.roles.includes(userRole) || false;
  };

  const applyFilters = () => {
    let projects = dashboardData?.projetRecents || [];
    
    // Filter by client
    if (filters.client !== 'all') {
      projects = projects.filter(p => p.clientNom === filters.client);
    }
    
    // Filter by status
    if (filters.status !== 'all') {
      projects = projects.filter(p => p.statut === filters.status);
    }
    
    // Filter by date
    if (filters.dateRange !== 'all') {
      const today = new Date();
      projects = projects.filter(p => {
        const projectDate = new Date(p.dateDebutPrevue || p.dateCreation);
        switch (filters.dateRange) {
          case 'week':
            return differenceInDays(today, projectDate) <= 7;
          case 'month':
            return differenceInDays(today, projectDate) <= 30;
          case 'quarter':
            return differenceInDays(today, projectDate) <= 90;
          default:
            return true;
        }
      });
    }
    
    setFilteredProjects(projects);
  };

  const generateNotifications = () => {
    const notifs = [];
    const today = new Date();
    
    // Milestones to validate
    const jalons = dashboardData?.jalonsAValider || [];
    if (Array.isArray(jalons)) {
      jalons.forEach(jalon => {
        if (jalon && (jalon.statut === 'NON_DEMARRE' || jalon.statut === 'EN_COURS')) {
          const dateFin = jalon.dateFin ? new Date(jalon.dateFin) : null;
          if (dateFin && differenceInDays(dateFin, today) <= 7) {
            notifs.push({
              id: `jalon-${jalon.id}`,
              type: 'warning',
              title: 'Jalon à valider',
              message: `${jalon.nom} - Échéance dans ${differenceInDays(dateFin, today)} jours`,
              date: new Date(),
              projectId: jalon.projetId,
            });
          }
        }
      });
    }
    
    // Delayed projects
    const projects = dashboardData?.projetRecents || [];
    if (Array.isArray(projects)) {
      projects.forEach(project => {
        if (project && project.dateFinPrevue) {
          const endDate = new Date(project.dateFinPrevue);
          if (isAfter(today, endDate) && project.statut !== 'TERMINE') {
            notifs.push({
              id: `project-${project.id}`,
              type: 'error',
              title: 'Projet en retard',
              message: `${project.nomProjet} - Retard de ${differenceInDays(today, endDate)} jours`,
              date: new Date(),
              projectId: project.id,
            });
          }
        }
      });
    }
    
    setNotifications(notifs);
  };

  const loadProjectHistory = async (projectId) => {
    // Simulate history loading
    const history = [
      {
        date: new Date(),
        action: 'Jalon validé',
        user: 'Jean Dupont',
        details: 'Phase de conception approuvée',
      },
      {
        date: new Date(Date.now() - 86400000),
        action: 'Document ajouté',
        user: 'Marie Martin',
        details: 'Cahier des charges v2.pdf',
      },
    ];
    setProjectHistory(history);
  };

  const getProjectProgress = (project) => {
    if (!project.progressionPourcentage) {
      const jalons = project.jalons || [];
      if (jalons.length === 0) return 0;
      
      const completed = jalons.filter(j => j.statut === 'TERMINE' || j.statut === 'VALIDE').length;
      return Math.round((completed / jalons.length) * 100);
    }
    return project.progressionPourcentage || 0;
  };

  const getUniqueClients = () => {
    const clients = dashboardData?.projetRecents?.map(p => p.clientNom).filter(Boolean) || [];
    return [...new Set(clients)];
  };

  const getStatusLabel = (status) => {
    const statusMap = {
      'NOUVEAU': 'Nouveau',
      'EN_COURS': 'En cours',
      'EN_ATTENTE': 'En attente',
      'TERMINE': 'Terminé',
      'ANNULE': 'Annulé',
    };
    return statusMap[status] || status;
  };

  const getMilestoneStatusLabel = (status) => {
    const statusMap = {
      'NON_DEMARRE': 'Non démarré',
      'EN_COURS': 'En cours',
      'TERMINE': 'Terminé',
      'VALIDE': 'Validé',
      'BLOQUE': 'Bloqué',
    };
    return statusMap[status] || status;
  };

  const getMilestoneIcon = (milestoneType) => {
    const milestone = MANDATORY_MILESTONES.find(m => m.type === milestoneType);
    const IconComponent = milestone?.icon || Flag;
    return <IconComponent sx={{ fontSize: 16 }} />;
  };

  const getCurrentActiveMilestone = (jalons) => {
    return jalons.find(j => j.statut === 'EN_COURS') || 
           jalons.find(j => j.statut === 'NON_DEMARRE');
  };

  // Timeline View
  const TimelineView = () => (
    <Box>
      {filteredProjects.length === 0 ? (
        <Alert severity="info" sx={{ mb: 3 }}>
          <Typography variant="h6">Aucun projet trouvé</Typography>
          <Typography variant="body2">
            {dashboardData?.projetRecents?.length === 0 
              ? 'Aucun projet disponible'
              : 'Aucun projet ne correspond aux filtres'
            }
          </Typography>
          <Button 
            variant="outlined" 
            sx={{ mt: 1 }}
            onClick={() => setFilters({ client: 'all', status: 'all', dateRange: 'all' })}
          >
            Réinitialiser les filtres
          </Button>
        </Alert>
      ) : (
        filteredProjects.map((project) => {
          const progress = getProjectProgress(project);
          const jalons = project.jalons || [];
          const currentMilestone = getCurrentActiveMilestone(jalons);
          
          return (
            <Card key={project.id} sx={{ 
              mb: 3, 
              border: `2px solid ${STATUS_COLORS[project.statut]}20`,
              opacity: project.canAccess ? 1 : 0.6
            }}>
              <CardContent>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                  <Box display="flex" alignItems="center" gap={2}>
                    <Circle sx={{ color: STATUS_COLORS[project.statut], fontSize: 16 }} />
                    <Box>
                      <Typography variant="h6" fontWeight="bold">
                        {project.nomProjet || 'Projet sans nom'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {project.clientNom || 'Client non spécifié'} • Réf: {project.referenceProjet || 'N/A'}
                      </Typography>
                      {currentMilestone && (
                        <Box display="flex" alignItems="center" gap={1} mt={0.5}>
                          <Chip 
                            label="Jalon actuel" 
                            size="small" 
                            variant="outlined"
                            color="primary"
                          />
                          <Typography variant="caption" color="primary.main">
                            {currentMilestone.nom}
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  </Box>
                  <Box display="flex" alignItems="center" gap={2}>
                    <Chip 
                      label={getStatusLabel(project.statut)} 
                      size="small"
                      sx={{ bgcolor: `${STATUS_COLORS[project.statut]}20`, color: STATUS_COLORS[project.statut] }}
                    />
                    <Box sx={{ minWidth: 100 }}>
                      <Typography variant="body2" color="text.secondary">
                        {progress}%
                      </Typography>
                      <LinearProgress 
                        variant="determinate" 
                        value={progress}
                        sx={{ 
                          height: 6, 
                          borderRadius: 3,
                          bgcolor: '#e0e0e0',
                          '& .MuiLinearProgress-bar': {
                            bgcolor: STATUS_COLORS[project.statut],
                          }
                        }}
                      />
                    </Box>
                  </Box>
                </Box>

                {/* Milestones Timeline */}
                {jalons.length > 0 ? (
                  <Timeline position="right" sx={{ p: 0, m: 0 }}>
                    {jalons.map((jalon, index) => (
                      <TimelineItem key={jalon.id || index}>
                        <TimelineOppositeContent sx={{ flex: 0.3, py: 1 }}>
                          <Typography variant="caption" color="text.secondary">
                            {jalon.dateFin && format(new Date(jalon.dateFin), 'dd MMM yyyy')}
                          </Typography>
                        </TimelineOppositeContent>
                        <TimelineSeparator>
                          <TimelineDot sx={{ 
                            bgcolor: MILESTONE_COLORS[jalon.statut],
                            border: jalon.canAccess ? '2px solid #1976d2' : 'none'
                          }}>
                            {getMilestoneIcon(jalon.type)}
                          </TimelineDot>
                          {index < jalons.length - 1 && <TimelineConnector />}
                        </TimelineSeparator>
                        <TimelineContent sx={{ py: 1 }}>
                          <Box display="flex" alignItems="center" gap={1}>
                            <Typography variant="body2" fontWeight="medium">
                              {jalon.nom}
                            </Typography>
                            {!jalon.canAccess && (
                              <Tooltip title="Jalon non accessible avec votre rôle">
                                <Lock sx={{ fontSize: 14, color: 'text.disabled' }} />
                              </Tooltip>
                            )}
                          </Box>
                          <Typography variant="caption" color="text.secondary">
                            {getMilestoneStatusLabel(jalon.statut)}
                          </Typography>
                          {jalon.description && (
                            <Typography variant="caption" color="text.secondary" display="block">
                              {jalon.description}
                            </Typography>
                          )}
                        </TimelineContent>
                      </TimelineItem>
                    ))}
                  </Timeline>
                ) : (
                  <Box sx={{ textAlign: 'center', py: 3, border: '1px dashed #e0e0e0', borderRadius: 1 }}>
                    <Flag sx={{ fontSize: 40, color: 'text.secondary', mb: 1 }} />
                    <Typography variant="body2" color="text.secondary">
                      Aucun jalon disponible
                    </Typography>
                  </Box>
                )}

                {/* Quick Actions */}
                <Box display="flex" gap={1} mt={2} pt={2} borderTop="1px solid #e0e0e0">
                  <Button 
                    size="small" 
                    startIcon={<History />}
                    onClick={() => {
                      setSelectedProject(project);
                      loadProjectHistory(project.id);
                    }}
                  >
                    Historique
                  </Button>
                  <Button 
                    size="small" 
                    startIcon={<Assignment />}
                    onClick={() => navigate(`/projects/${project.id}`)}
                    disabled={!project.canAccess}
                  >
                    Détails
                  </Button>
                </Box>
              </CardContent>
            </Card>
          );
        })
      )}
    </Box>
  );

  // Kanban View
  const KanbanView = () => {
    const statuses = ['NOUVEAU', 'EN_COURS', 'EN_ATTENTE', 'TERMINE'];
    
    return (
      <Grid container spacing={3}>
        {statuses.map(status => {
          const statusProjects = filteredProjects.filter(p => p.statut === status);
          
          return (
            <Grid item xs={12} sm={6} md={3} key={status}>
              <Paper sx={{ p: 2.5, bgcolor: `${STATUS_COLORS[status]}10`, minHeight: 500 }}>
                <Box display="flex" alignItems="center" gap={1} mb={3}>
                  <Circle sx={{ color: STATUS_COLORS[status], fontSize: 14 }} />
                  <Typography variant="h6" fontWeight="bold" fontSize={18}>
                    {getStatusLabel(status)}
                  </Typography>
                  <Chip label={statusProjects.length} size="small" sx={{ ml: 'auto' }} />
                </Box>
                
                <Box>
                  {statusProjects.map(project => {
                    const currentMilestone = getCurrentActiveMilestone(project.jalons || []);
                    
                    return (
                      <Card 
                        key={project.id} 
                        sx={{ 
                          mb: 2, 
                          cursor: project.canAccess ? 'pointer' : 'not-allowed', 
                          '&:hover': { boxShadow: project.canAccess ? 3 : 0 },
                          opacity: project.canAccess ? 1 : 0.6
                        }} 
                        onClick={() => project.canAccess && setSelectedProject(project)}
                      >
                        <CardContent sx={{ p: 2 }}>
                          <Typography variant="body1" fontWeight="bold" gutterBottom fontSize={15}>
                            {project.nomProjet || 'Projet sans nom'}
                          </Typography>
                          <Typography variant="body2" color="text.secondary" gutterBottom>
                            {project.clientNom || 'Client non spécifié'}
                          </Typography>
                          
                          {/* Current Milestone */}
                          {currentMilestone && (
                            <Box display="flex" alignItems="center" gap={1} mb={1}>
                              {getMilestoneIcon(currentMilestone.type)}
                              <Typography variant="caption" color="primary.main" fontWeight="medium">
                                {currentMilestone.nom}
                              </Typography>
                              {!project.canAccess && (
                                <Tooltip title="Jalon non accessible avec votre rôle">
                                  <Lock sx={{ fontSize: 12, color: 'text.disabled', ml: 'auto' }} />
                                </Tooltip>
                              )}
                            </Box>
                          )}
                          
                          <Box display="flex" alignItems="center" gap={1} mt={1}>
                            <LinearProgress 
                              variant="determinate" 
                              value={getProjectProgress(project)}
                              sx={{ flex: 1, height: 6, borderRadius: 3 }}
                            />
                            <Typography variant="caption" fontWeight="medium">
                              {getProjectProgress(project)}%
                            </Typography>
                          </Box>
                          {project.dateFinPrevue && (
                            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                              Échéance: {format(new Date(project.dateFinPrevue), 'dd MMM yyyy')}
                            </Typography>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                  {statusProjects.length === 0 && (
                    <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 4 }}>
                      Aucun projet
                    </Typography>
                  )}
                </Box>
              </Paper>
            </Grid>
          );
        })}
      </Grid>
    );
  };

  if (loading) {
    return (
      <Container maxWidth="xl" sx={{ mt: 4 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <Typography>Chargement...</Typography>
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ mt: 2, mb: 4 }}>
      {/* Header with filters and notifications */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" fontWeight="bold">
          Tableau de bord
        </Typography>
        <Box display="flex" gap={2} alignItems="center">
          <Badge badgeContent={notifications.length} color="error">
            <IconButton onClick={() => setShowNotifications(true)}>
              <Notifications />
            </IconButton>
          </Badge>
          <Button variant="outlined" size="small" onClick={loadDashboardData}>
            Actualiser
          </Button>
        </Box>
      </Box>

      {/* Role-based access information */}
      {currentUser?.role === 'ROLE_EMPLOYEE' && (
        <Alert severity="info" sx={{ mb: 2 }}>
          Veuillez attendre que l'administrateur vous assigne un rôle spécifique pour accéder aux projets.
        </Alert>
      )}

      {/* Filters Bar */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Box display="flex" gap={2} alignItems="center" flexWrap="wrap">
          <FilterList />
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Client</InputLabel>
            <Select
              value={filters.client}
              onChange={(e) => setFilters({ ...filters, client: e.target.value })}
              label="Client"
            >
              <MenuItem value="all">Tous</MenuItem>
              {getUniqueClients().map(client => (
                <MenuItem key={client} value={client}>{client}</MenuItem>
              ))}
            </Select>
          </FormControl>
          
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Statut</InputLabel>
            <Select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              label="Statut"
            >
              <MenuItem value="all">Tous</MenuItem>
              {Object.keys(STATUS_COLORS).map(status => (
                <MenuItem key={status} value={status}>{getStatusLabel(status)}</MenuItem>
              ))}
            </Select>
          </FormControl>
          
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>Période</InputLabel>
            <Select
              value={filters.dateRange}
              onChange={(e) => setFilters({ ...filters, dateRange: e.target.value })}
              label="Période"
            >
              <MenuItem value="all">Tous</MenuItem>
              <MenuItem value="week">Cette semaine</MenuItem>
              <MenuItem value="month">Ce mois</MenuItem>
              <MenuItem value="quarter">Ce trimestre</MenuItem>
            </Select>
          </FormControl>
        </Box>
      </Paper>

      {/* Quick Stats */}
      <Grid container spacing={2} mb={3}>
        <Grid item xs={6} sm={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 2 }}>
              <Typography variant="h4" fontWeight="bold" color="primary">
                {dashboardData?.totalProjets || 0}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Projets totaux
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 2 }}>
              <Typography variant="h4" fontWeight="bold" sx={{ color: STATUS_COLORS.EN_COURS }}>
                {dashboardData?.projetsEnCours || 0}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                En cours
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 2 }}>
              <Typography variant="h4" fontWeight="bold" sx={{ color: STATUS_COLORS.TERMINE }}>
                {dashboardData?.projetsTermines || 0}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Terminés
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} sm={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 2 }}>
              <Typography variant="h4" fontWeight="bold" sx={{ color: '#FF9800' }}>
                {dashboardData?.jalonsAValider?.length || 0}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Jalons actifs
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Timeline / Kanban Tabs */}
      <Paper sx={{ mb: 3 }}>
        <Tabs value={activeTab} onChange={(e, v) => setActiveTab(v)}>
          <Tab label="Vue chronologique" />
          <Tab label="Vue Kanban" />
        </Tabs>
      </Paper>

      {/* Main Content */}
      {activeTab === 0 ? <TimelineView /> : <KanbanView />}

      {/* Notifications Dialog */}
      <Dialog open={showNotifications} onClose={() => setShowNotifications(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          Notifications ({notifications.length})
        </DialogTitle>
        <DialogContent>
          <List>
            {notifications.map(notif => (
              <ListItem key={notif.id}>
                <ListItemIcon>
                  {notif.type === 'error' ? <Error color="error" /> : <Warning color="warning" />}
                </ListItemIcon>
                <ListItemText
                  primary={notif.title}
                  secondary={notif.message}
                />
              </ListItem>
            ))}
          </List>
          {notifications.length === 0 && (
            <Typography color="text.secondary" textAlign="center">
              Aucune notification
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowNotifications(false)}>Fermer</Button>
        </DialogActions>
      </Dialog>

      {/* History Dialog */}
      <Dialog open={!!selectedProject && projectHistory.length > 0} onClose={() => setProjectHistory([])} maxWidth="md" fullWidth>
        <DialogTitle>
          Historique - {selectedProject?.nomProjet}
        </DialogTitle>
        <DialogContent>
          <List>
            {projectHistory.map((entry, index) => (
              <ListItem key={index}>
                <ListItemIcon>
                  <History />
                </ListItemIcon>
                <ListItemText
                  primary={entry.action}
                  secondary={
                    <>
                      {entry.details} • Par {entry.user}
                      <br />
                      {format(entry.date, 'dd/MM/yyyy HH:mm')}
                    </>
                  }
                />
              </ListItem>
            ))}
          </List>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setProjectHistory([])}>Fermer</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

export default Dashboard;