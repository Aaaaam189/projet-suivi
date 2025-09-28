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
} from '@mui/icons-material';
import { format, differenceInDays, isAfter, isBefore } from 'date-fns';
import { fr, enUS } from 'date-fns/locale';
import { useLanguage } from '../contexts/LanguageContext';
import dataService from '../services/dataService';
import { useNavigate } from 'react-router-dom';

// Couleurs par statut de projet
const STATUS_COLORS = {
  NOUVEAU: '#9C27B0',
  EN_COURS: '#2196F3',
  EN_ATTENTE: '#FF9800',
  TERMINE: '#4CAF50',
  ANNULE: '#F44336',
};

// Couleurs par statut de jalon
const MILESTONE_COLORS = {
  NON_DEMARRE: '#FFC107',
  EN_COURS: '#2196F3',
  TERMINE: '#4CAF50',
  VALIDE: '#4CAF50',
  BLOQUE: '#F44336',
};

function Dashboard() {
  const navigate = useNavigate(); 
  const { t, formatDate, language } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [activeTab, setActiveTab] = useState(0);
  const [selectedProject, setSelectedProject] = useState(null);
  const [showNotifications, setShowNotifications] = useState(false);
  
  // Filtres
  const [filters, setFilters] = useState({
    client: 'all',
    status: 'all',
    dateRange: 'all',
  });
  
  // Données filtrées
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
      setDashboardData(stats);
      
      // Si pas de projets dans la réponse mais total > 0, charger séparément
      if (stats.totalProjets > 0 && (!stats.projetRecents || stats.projetRecents.length === 0)) {
        const projects = await dataService.getAllProjects();
        setDashboardData(prev => ({
          ...prev,
          projetRecents: projects,
        }));
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let projects = dashboardData?.projetRecents || [];
    
    // Filtre par client
    if (filters.client !== 'all') {
      projects = projects.filter(p => p.clientNom === filters.client);
    }
    
    // Filtre par statut
    if (filters.status !== 'all') {
      projects = projects.filter(p => p.statut === filters.status);
    }
    
    // Filtre par date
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
    
    // Jalons à valider
    dashboardData?.jalonsAValider?.forEach(jalon => {
      if (jalon.statut === 'NON_DEMARRE' || jalon.statut === 'EN_COURS') {
        const dateFin = jalon.dateFin ? new Date(jalon.dateFin) : null;
        if (dateFin && differenceInDays(dateFin, today) <= 7) {
          notifs.push({
            id: `jalon-${jalon.id}`,
            type: 'warning',
            title: t('dashboard.milestoneToValidate'),
            message: `${jalon.nom} - ${t('dashboard.deadline')} ${t('dashboard.in')} ${differenceInDays(dateFin, today)} ${t('dashboard.days')}`,
            date: new Date(),
            projectId: jalon.projetId,
          });
        }
      }
    });
    
    // Projets en retard
    dashboardData?.projetRecents?.forEach(project => {
      if (project.dateFinPrevue) {
        const endDate = new Date(project.dateFinPrevue);
        if (isAfter(today, endDate) && project.statut !== 'TERMINE') {
          notifs.push({
            id: `project-${project.id}`,
            type: 'error',
            title: t('dashboard.projectDelayed'),
            message: `${project.nomProjet} - ${t('dashboard.delay')} ${differenceInDays(today, endDate)} ${t('dashboard.days')}`,
            date: new Date(),
            projectId: project.id,
          });
        }
      }
    });
    
    setNotifications(notifs);
  };

  const loadProjectHistory = async (projectId) => {
    // Simuler le chargement de l'historique
    const history = [
      {
        date: new Date(),
        action: t('dashboard.milestoneValidated'),
        user: 'Jean Dupont',
        details: t('dashboard.designPhaseApproved'),
      },
      {
        date: new Date(Date.now() - 86400000),
        action: t('dashboard.documentAdded'),
        user: 'Marie Martin',
        details: 'Cahier des charges v2.pdf',
      },
      {
        date: new Date(Date.now() - 172800000),
        action: t('dashboard.statusChanged'),
        user: 'Pierre Durand',
        details: `${t('dashboard.from')} "${t('dashboard.new')}" ${t('dashboard.to')} "${t('dashboard.inProgress')}"`,
      },
    ];
    setProjectHistory(history);
  };

  const getProjectProgress = (project) => {
    if (!project.progressionPourcentage) {
      const jalons = dashboardData?.jalonsAValider?.filter(j => j.projetId === project.id) || [];
      if (jalons.length === 0) return 0;
      
      const completed = jalons.filter(j => j.statut === 'TERMINE' || j.statut === 'VALIDE').length;
      return Math.round((completed / jalons.length) * 100);
    }
    return project.progressionPourcentage;
  };

  const getUniqueClients = () => {
    const clients = dashboardData?.projetRecents?.map(p => p.clientNom).filter(Boolean) || [];
    return [...new Set(clients)];
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'NOUVEAU':
        return t('dashboard.new');
      case 'EN_COURS':
        return t('dashboard.inProgress');
      case 'EN_ATTENTE':
        return t('dashboard.onHold');
      case 'TERMINE':
        return t('dashboard.completed');
      case 'ANNULE':
        return t('dashboard.cancelled');
      default:
        return status;
    }
  };

  // Vue Timeline
  const TimelineView = () => (
    <Box>
      {filteredProjects.map((project) => {
        const progress = getProjectProgress(project);
        const jalons = dashboardData?.jalonsAValider?.filter(j => j.projetId === project.id) || [];
        
        return (
          <Card key={project.id} sx={{ mb: 3, border: `2px solid ${STATUS_COLORS[project.statut]}20` }}>
            <CardContent>
              <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                <Box display="flex" alignItems="center" gap={2}>
                  <Circle sx={{ color: STATUS_COLORS[project.statut], fontSize: 16 }} />
                  <Box>
                    <Typography variant="h6" fontWeight="bold">
                      {project.nomProjet}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {project.clientNom} • Ref: {project.referenceProjet}
                    </Typography>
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

              {/* Timeline des jalons */}
              {jalons.length > 0 && (
                <Timeline position="right" sx={{ p: 0, m: 0 }}>
                  {jalons.map((jalon, index) => (
                    <TimelineItem key={jalon.id}>
                      <TimelineOppositeContent sx={{ flex: 0.3, py: 1 }}>
                        <Typography variant="caption" color="text.secondary">
                          {jalon.dateFin && format(new Date(jalon.dateFin), 'dd MMM yyyy', { 
                            locale: language === 'fr' ? fr : enUS 
                          })}
                        </Typography>
                      </TimelineOppositeContent>
                      <TimelineSeparator>
                        <TimelineDot sx={{ bgcolor: MILESTONE_COLORS[jalon.statut] }}>
                          {jalon.statut === 'VALIDE' ? <CheckCircle sx={{ fontSize: 16 }} /> :
                           jalon.statut === 'BLOQUE' ? <Error sx={{ fontSize: 16 }} /> :
                           jalon.statut === 'EN_COURS' ? <Schedule sx={{ fontSize: 16 }} /> :
                           <Flag sx={{ fontSize: 16 }} />}
                        </TimelineDot>
                        {index < jalons.length - 1 && <TimelineConnector />}
                      </TimelineSeparator>
                      <TimelineContent sx={{ py: 1 }}>
                        <Typography variant="body2" fontWeight="medium">
                          {jalon.nom}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {getStatusLabel(jalon.statut)}
                        </Typography>
                      </TimelineContent>
                    </TimelineItem>
                  ))}
                </Timeline>
              )}

              {/* Actions rapides */}
              <Box display="flex" gap={1} mt={2} pt={2} borderTop="1px solid #e0e0e0">
                <Button 
                  size="small" 
                  startIcon={<History />}
                  onClick={() => {
                    setSelectedProject(project);
                    loadProjectHistory(project.id);
                  }}
                >
                  {t('dashboard.history')}
                </Button>
                <Button 
                    size="small" 
                    startIcon={<Assignment />}
                    onClick={() => navigate(`/projects/${project.id}`)}
                  >
                  {t('dashboard.details')}
                </Button>
              </Box>
            </CardContent>
          </Card>
        );
      })}
    </Box>
  );

  // Vue Kanban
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
                  {statusProjects.map(project => (
                    <Card key={project.id} sx={{ mb: 2, cursor: 'pointer', '&:hover': { boxShadow: 3 } }} onClick={() => setSelectedProject(project)}>
                      <CardContent sx={{ p: 2 }}>
                        <Typography variant="body1" fontWeight="bold" gutterBottom fontSize={15}>
                          {project.nomProjet}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          {project.clientNom}
                        </Typography>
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
                            {t('dashboard.deadline')}: {format(new Date(project.dateFinPrevue), 'dd MMM yyyy', {
                              locale: language === 'fr' ? fr : enUS
                            })}
                          </Typography>
                        )}
                      </CardContent>
                    </Card>
                  ))}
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
        <Typography>{t('common.loading')}</Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ mt: 2, mb: 4 }}>
      {/* Header avec filtres et notifications */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4" fontWeight="bold">
          {t('dashboard.title')}
        </Typography>
        <Box display="flex" gap={2} alignItems="center">
          <Badge badgeContent={notifications.length} color="error">
            <IconButton onClick={() => setShowNotifications(true)}>
              <Notifications />
            </IconButton>
          </Badge>
          <Button variant="outlined" size="small" onClick={loadDashboardData}>
            {t('dashboard.refresh')}
          </Button>
        </Box>
      </Box>

      {/* Barre de filtres */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Box display="flex" gap={2} alignItems="center" flexWrap="wrap">
          <FilterList />
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>{t('dashboard.client')}</InputLabel>
            <Select
              value={filters.client}
              onChange={(e) => setFilters({ ...filters, client: e.target.value })}
              label={t('dashboard.client')}
            >
              <MenuItem value="all">{t('dashboard.all')}</MenuItem>
              {getUniqueClients().map(client => (
                <MenuItem key={client} value={client}>{client}</MenuItem>
              ))}
            </Select>
          </FormControl>
          
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>{t('dashboard.status')}</InputLabel>
            <Select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              label={t('dashboard.status')}
            >
              <MenuItem value="all">{t('dashboard.all')}</MenuItem>
              {Object.keys(STATUS_COLORS).map(status => (
                <MenuItem key={status} value={status}>{getStatusLabel(status)}</MenuItem>
              ))}
            </Select>
          </FormControl>
          
          <FormControl size="small" sx={{ minWidth: 150 }}>
            <InputLabel>{t('dashboard.period')}</InputLabel>
            <Select
              value={filters.dateRange}
              onChange={(e) => setFilters({ ...filters, dateRange: e.target.value })}
              label={t('dashboard.period')}
            >
              <MenuItem value="all">{t('dashboard.all')}</MenuItem>
              <MenuItem value="week">{t('dashboard.thisWeek')}</MenuItem>
              <MenuItem value="month">{t('dashboard.thisMonth')}</MenuItem>
              <MenuItem value="quarter">{t('dashboard.thisQuarter')}</MenuItem>
            </Select>
          </FormControl>
        </Box>
      </Paper>

      {/* Statistiques rapides */}
      <Grid container spacing={2} mb={3}>
        <Grid item xs={6} sm={3}>
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 2 }}>
              <Typography variant="h4" fontWeight="bold" color="primary">
                {dashboardData?.totalProjets || 0}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {t('dashboard.totalProjects')}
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
                {t('dashboard.inProgress')}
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
                {t('dashboard.completed')}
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
                {t('dashboard.activeMilestones')}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Onglets Timeline / Kanban */}
      <Paper sx={{ mb: 3 }}>
        <Tabs value={activeTab} onChange={(e, v) => setActiveTab(v)}>
          <Tab label={t('dashboard.viewTimeline')} />
          <Tab label={t('dashboard.viewKanban')} />
        </Tabs>
      </Paper>

      {/* Contenu principal */}
      {activeTab === 0 ? <TimelineView /> : <KanbanView />}

      {/* Dialog Notifications */}
      <Dialog open={showNotifications} onClose={() => setShowNotifications(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {t('dashboard.notifications')} ({notifications.length})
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
              {t('dashboard.noNotifications')}
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowNotifications(false)}>{t('common.close')}</Button>
        </DialogActions>
      </Dialog>

      {/* Dialog Historique */}
      <Dialog open={!!selectedProject && projectHistory.length > 0} onClose={() => setProjectHistory([])} maxWidth="md" fullWidth>
        <DialogTitle>
          {t('dashboard.history')} - {selectedProject?.nomProjet}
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
                      {entry.details} • {t('common.by')} {entry.user}
                      <br />
                      {format(entry.date, 'dd/MM/yyyy HH:mm', {
                        locale: language === 'fr' ? fr : enUS
                      })}
                    </>
                  }
                />
              </ListItem>
            ))}
          </List>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setProjectHistory([])}>{t('common.close')}</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}

export default Dashboard;