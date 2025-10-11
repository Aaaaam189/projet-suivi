import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Button,
  TextField,
  InputAdornment,
  Chip,
  IconButton,
  Menu,
  MenuItem,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  FormControl,
  InputLabel,
  Select,
  LinearProgress,
  CircularProgress,
  Alert,
  Stepper,
  Step,
  StepLabel,
  Card,
  CardContent,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import {
  Add,
  Search,
  FilterList,
  MoreVert,
  Edit,
  Delete,
  Visibility,
  Download,
  Assignment,
  CheckCircle,
  Schedule,
  Warning,
  Lock,
  LockOpen,
  Timeline,
  Block,
  Error as ErrorIcon,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useSnackbar } from 'notistack';
import { useSelector } from 'react-redux';
import dataService from '../../services/dataService';
import projectService from '../../services/projectService';
import api from '../../services/api';

function Projects() {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const currentUser = useSelector((state) => state.auth.user);
  
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [milestoneDialogOpen, setMilestoneDialogOpen] = useState(false);
  const [projectMilestones, setProjectMilestones] = useState([]);
  const [showLockedProjects, setShowLockedProjects] = useState(false);

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      // Get all projects with role-based filtering from backend
      const data = await dataService.getAllProjects();
      const projectsArray = Array.isArray(data) ? data : [];

      // For each project, get milestone information and check access
      const projectsWithAccess = await Promise.all(
        projectsArray.map(async (project) => {
          try {
            // Get jalons for this project
            const jalonsResponse = await api.get(`/api/projets/${project.id}/jalons`);
            const jalons = jalonsResponse.data || [];
            
            // Check if user can access this project
            const canAccess = await checkUserAccessToProject(project.id, jalons, currentUser);
            
            return {
              ...project,
              jalons,
              canAccess,
              nombreMilestones: jalons.length,
              milestonesCompleted: jalons.filter(j => 
                j.statut === 'VALIDE'
              ).length,
              blockingMilestones: canAccess.blockingMilestones || [],
            };
          } catch (error) {
            console.error(`Error fetching milestones for project ${project.id}:`, error);
            return {
              ...project,
              jalons: [],
              canAccess: { accessible: true, reason: 'Erreur de chargement' },
              nombreMilestones: 0,
              milestonesCompleted: 0,
              blockingMilestones: [],
            };
          }
        })
      );

      setProjects(projectsWithAccess);
    } catch (error) {
      enqueueSnackbar('Erreur lors du chargement des projets', { variant: 'error' });
      console.error('Error loading projects:', error);
      setProjects([]);
    } finally {
      setLoading(false);
    }
  };

  // SIMPLIFIED ACCESS CHECK - Any assigned user can see and access the project
  const checkUserAccessToProject = async (projectId, jalons, user) => {
    // Admin and Chef de Projet always have access to all projects
    if (user?.role === 'ROLE_ADMIN' || user?.role === 'ROLE_CHEF_PROJET') {
      return { accessible: true, reason: 'Admin/Chef de Projet' };
    }

    if (!user) {
      return { accessible: false, reason: 'Utilisateur non connecté' };
    }

    // Check if user is assigned to ANY milestone in this project
    const userAssignedMilestones = jalons.filter(jalon => 
      jalon.assignedUserId === user.id
    );

    if (userAssignedMilestones.length > 0) {
      return { 
        accessible: true, 
        reason: `Assigné à ${userAssignedMilestones.length} jalon(s)`,
        accessibleMilestones: userAssignedMilestones
      };
    }

    return { 
      accessible: false, 
      reason: 'Non assigné à ce projet' 
    };
  };

  // NEW: Check if user can create projects (only Admin and Chef de Projet)
  const canCreateProjects = () => {
    return currentUser?.role === 'ROLE_ADMIN' || currentUser?.role === 'ROLE_CHEF_PROJET';
  };

  const handleViewMilestones = async (project) => {
    setSelectedProject(project);
    setProjectMilestones(project.jalons || []);
    setMilestoneDialogOpen(true);
  };

  const handleDelete = async () => {
    try {
      await dataService.deleteProject(selectedProject.id);
      enqueueSnackbar('Projet supprimé avec succès', { variant: 'success' });
      setDeleteDialogOpen(false);
      setSelectedProject(null);
      fetchProjects(); // Refresh the list
    } catch (error) {
      console.error('Delete project error:', error);
      
      // More detailed error handling
      if (error.response) {
        console.error('Response data:', error.response.data);
        console.error('Response status:', error.response.status);
      }
      
      enqueueSnackbar(
        error.response?.data?.message || 'Erreur lors de la suppression du projet', 
        { variant: 'error' }
      );
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'EN_COURS': return <Schedule fontSize="small" />;
      case 'TERMINE': return <CheckCircle fontSize="small" />;
      case 'EN_ATTENTE': return <Warning fontSize="small" />;
      case 'NOUVEAU': return <Assignment fontSize="small" />;
      default: return null;
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'EN_COURS': return 'primary';
      case 'TERMINE': return 'success';
      case 'EN_ATTENTE': return 'warning';
      case 'NOUVEAU': return 'info';
      default: return 'default';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'EN_COURS': return 'En cours';
      case 'TERMINE': return 'Terminé';
      case 'EN_ATTENTE': return 'En attente';
      case 'NOUVEAU': return 'Nouveau';
      case 'ANNULE': return 'Annulé';
      default: return status;
    }
  };

  const getMilestoneStatusColor = (status) => {
    switch (status) {
      case 'NON_DEMARRE': return 'default';
      case 'EN_COURS': return 'primary';
      case 'TERMINE': return 'info';
      case 'VALIDE': return 'success';
      case 'BLOQUE': return 'error';
      default: return 'default';
    }
  };

  const getAccessTooltip = (project) => {
    if (project.canAccess.accessible) {
      return project.canAccess.reason;
    } else {
      return project.canAccess.reason;
    }
  };

  const columns = [
    {
      field: 'referenceProjet',
      headerName: 'Référence',
      width: 130,
      renderCell: (params) => (
        <Box display="flex" alignItems="center" gap={1}>
          {!params.row.canAccess.accessible && (
            <Tooltip title={getAccessTooltip(params.row)}>
              <Lock fontSize="small" color="error" />
            </Tooltip>
          )}
          {params.row.canAccess.accessible && params.row.canAccess.accessibleMilestones && (
            <Tooltip title={`Assigné à ${params.row.canAccess.accessibleMilestones.length} jalon(s)`}>
              <Assignment fontSize="small" color="success" />
            </Tooltip>
          )}
          <Typography
            variant="body2"
            sx={{
              fontWeight: 'bold',
              color: params.row.canAccess.accessible ? 'primary.main' : 'text.disabled',
              cursor: params.row.canAccess.accessible ? 'pointer' : 'not-allowed',
              '&:hover': params.row.canAccess.accessible ? { textDecoration: 'underline' } : {},
            }}
            onClick={() => params.row.canAccess.accessible && navigate(`/project-detail/${params.row.id}`)}
          >
            {params.value}
          </Typography>
        </Box>
      ),
    },
    {
      field: 'nomProjet',
      headerName: 'Nom du projet',
      flex: 1,
      minWidth: 200,
    },
    {
      field: 'clientNom',
      headerName: 'Client',
      width: 150,
    },
    {
      field: 'statut',
      headerName: 'Statut',
      width: 120,
      renderCell: (params) => (
        <Chip
          icon={getStatusIcon(params.value)}
          label={getStatusLabel(params.value)}
          color={getStatusColor(params.value)}
          size="small"
        />
      ),
    },
    {
      field: 'progressionPourcentage',
      headerName: 'Progression',
      width: 140,
      renderCell: (params) => {
        const value = params.value || 
          (params.row.milestonesCompleted && params.row.nombreMilestones
            ? Math.round((params.row.milestonesCompleted / params.row.nombreMilestones) * 100)
            : 0);
        
        return (
          <Box sx={{ width: '100%', display: 'flex', alignItems: 'center', gap: 1 }}>
            <LinearProgress
              variant="determinate"
              value={value}
              sx={{ 
                flex: 1, 
                height: 6, 
                borderRadius: 3,
                backgroundColor: params.row.canAccess.accessible ? 'primary.light' : 'action.disabled',
              }}
              color={params.row.canAccess.accessible ? "primary" : "inherit"}
            />
            <Typography variant="caption" color={params.row.canAccess.accessible ? "text.primary" : "text.disabled"}>
              {value}%
            </Typography>
          </Box>
        );
      },
    },
    {
      field: 'accessStatus',
      headerName: 'Accès',
      width: 100,
      renderCell: (params) => (
        <Tooltip title={getAccessTooltip(params.row)}>
          <Chip
            label={params.row.canAccess.accessible ? "Accès" : "Bloqué"}
            color={params.row.canAccess.accessible ? "success" : "error"}
            size="small"
            variant={params.row.canAccess.accessible ? "filled" : "outlined"}
          />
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
          <Tooltip title="Voir jalons">
            <IconButton
              size="small"
              onClick={() => handleViewMilestones(params.row)}
            >
              <Timeline fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title={params.row.canAccess.accessible ? "Voir détails" : getAccessTooltip(params.row)}>
            <span>
              <IconButton
                size="small"
                onClick={() => navigate(`/project-detail/${params.row.id}`)}
                disabled={!params.row.canAccess.accessible}
              >
                <Visibility fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Plus d'options">
            <IconButton
              size="small"
              onClick={(e) => {
                setAnchorEl(e.currentTarget);
                setSelectedProject(params.row);
              }}
            >
              <MoreVert fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      ),
    },
  ];

  const filteredProjects = projects.filter((project) => {
    // Text search
    const matchesSearch =
      project.nomProjet?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      project.referenceProjet?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      project.clientNom?.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Status filter
    const matchesStatus = filterStatus === 'all' || project.statut === filterStatus;
    
    // Access filter (show only accessible projects unless explicitly showing locked)
    const matchesAccess = showLockedProjects || project.canAccess.accessible;
    
    return matchesSearch && matchesStatus && matchesAccess;
  });

  if (loading) {
    return (
      <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
        <Box display="flex" justifyContent="center" alignItems="center" height="60vh">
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
            Projets ({filteredProjects.length})
          </Typography>
          <Box display="flex" gap={2}>
            <Button
              variant={showLockedProjects ? "contained" : "outlined"}
              startIcon={showLockedProjects ? <LockOpen /> : <Lock />}
              onClick={() => setShowLockedProjects(!showLockedProjects)}
              color={showLockedProjects ? "warning" : "default"}
            >
              {showLockedProjects ? 'Masquer verrouillés' : 'Afficher verrouillés'}
            </Button>
            
            {/* UPDATED: Conditionally show "Nouveau Projet" button */}
            {canCreateProjects() && (
              <Button
                variant="contained"
                startIcon={<Add />}
                onClick={() => navigate('/projects/new')}
                sx={{
                  background: 'linear-gradient(45deg, #1976d2 30%, #42a5f5 90%)',
                  boxShadow: '0 3px 5px 2px rgba(33, 150, 243, .3)',
                }}
              >
                Nouveau projet
              </Button>
            )}
          </Box>
        </Box>

        {/* Role-based info alert */}
        {currentUser?.role && currentUser.role !== 'ROLE_ADMIN' && currentUser.role !== 'ROLE_CHEF_PROJET' && (
          <Alert severity="info" sx={{ mb: 2 }}>
            En tant que {currentUser.role.replace('ROLE_', '').toLowerCase()}, vous voyez les projets 
            auxquels vous êtes assigné.
          </Alert>
        )}

        {/* Access Statistics */}
        <Grid container spacing={2} sx={{ mb: 2 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h4" color="success.main">
                  {projects.filter(p => p.canAccess.accessible).length}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Projets accessibles
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h4" color="error.main">
                  {projects.filter(p => !p.canAccess.accessible).length}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Projets bloqués
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h4" color="primary.main">
                  {projects.reduce((sum, p) => sum + p.milestonesCompleted, 0)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Jalons validés
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent sx={{ textAlign: 'center' }}>
                <Typography variant="h4" color="warning.main">
                  {projects.reduce((sum, p) => sum + (p.jalons?.filter(j => j.assignedUserId === currentUser?.id).length || 0), 0)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Mes jalons
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Filters */}
        <Paper sx={{ p: 2, mb: 3 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                variant="outlined"
                placeholder="Rechercher un projet..."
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
            <Grid item xs={12} md={3}>
              <FormControl fullWidth>
                <InputLabel>Statut</InputLabel>
                <Select
                  value={filterStatus}
                  label="Statut"
                  onChange={(e) => setFilterStatus(e.target.value)}
                >
                  <MenuItem value="all">Tous</MenuItem>
                  <MenuItem value="NOUVEAU">Nouveau</MenuItem>
                  <MenuItem value="EN_COURS">En cours</MenuItem>
                  <MenuItem value="EN_ATTENTE">En attente</MenuItem>
                  <MenuItem value="TERMINE">Terminé</MenuItem>
                  <MenuItem value="ANNULE">Annulé</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={3}>
              <Button
                fullWidth
                variant="outlined"
                startIcon={<Download />}
                sx={{ height: '56px' }}
              >
                Exporter
              </Button>
            </Grid>
          </Grid>
        </Paper>

        {/* Data Grid */}
        <Paper sx={{ height: 600, width: '100%' }}>
          <DataGrid
            rows={filteredProjects}
            columns={columns}
            pageSize={10}
            rowsPerPageOptions={[10, 25, 50]}
            checkboxSelection={false}
            disableSelectionOnClick
            loading={loading}
            sx={{
              '& .MuiDataGrid-row': {
                '&.Mui-disabled': {
                  opacity: 0.6,
                  backgroundColor: 'action.disabledBackground',
                },
              },
              '& .MuiDataGrid-cell:hover': {
                cursor: 'pointer',
              },
            }}
            getRowClassName={(params) => !params.row.canAccess.accessible ? 'Mui-disabled' : ''}
          />
        </Paper>

        {/* Action Menu */}
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={() => setAnchorEl(null)}
        >
          <MenuItem onClick={() => handleViewMilestones(selectedProject)}>
            <Timeline fontSize="small" sx={{ mr: 1 }} />
            Voir jalons
          </MenuItem>
          <MenuItem 
            onClick={() => navigate(`/project-detail/${selectedProject?.id}`)}
            disabled={!selectedProject?.canAccess.accessible}
          >
            <Visibility fontSize="small" sx={{ mr: 1 }} />
            Voir détails du projet
          </MenuItem>
          {currentUser?.role === 'ROLE_ADMIN' && (
            <MenuItem
              onClick={() => {
                setDeleteDialogOpen(true);
                setAnchorEl(null);
              }}
              sx={{ color: 'error.main' }}
            >
              <Delete fontSize="small" sx={{ mr: 1 }} />
              Supprimer
            </MenuItem>
          )}
        </Menu>

        {/* Milestone Dialog */}
        <Dialog 
          open={milestoneDialogOpen} 
          onClose={() => setMilestoneDialogOpen(false)} 
          maxWidth="md" 
          fullWidth
        >
          <DialogTitle>
            Jalons du projet: {selectedProject?.nomProjet}
            {selectedProject?.canAccess && !selectedProject.canAccess.accessible && (
              <Alert severity="warning" sx={{ mt: 1 }}>
                <Typography variant="body2">
                  {selectedProject.canAccess.reason}
                </Typography>
              </Alert>
            )}
          </DialogTitle>
          <DialogContent>
            {projectMilestones.length > 0 ? (
              <Stepper 
                orientation="vertical" 
                activeStep={projectMilestones.findIndex(m => m.statut === 'EN_COURS')}
              >
                {projectMilestones.map((milestone, index) => (
                  <Step key={milestone.id} completed={milestone.statut === 'VALIDE'}>
                    <StepLabel 
                      error={milestone.statut === 'BLOQUE'}
                      StepIconProps={{
                        error: milestone.statut === 'BLOQUE',
                      }}
                    >
                      <Box display="flex" alignItems="center" gap={1}>
                        <Typography>{milestone.nom}</Typography>
                        <Chip 
                          label={milestone.statut} 
                          size="small" 
                          color={getMilestoneStatusColor(milestone.statut)}
                        />
                        {milestone.assignedUserId === currentUser?.id && (
                          <Chip 
                            label="Assigné à moi"
                            size="small"
                            variant="outlined"
                            color="success"
                          />
                        )}
                        {milestone.assignedUserName && milestone.assignedUserId !== currentUser?.id && (
                          <Chip 
                            label={`Assigné à: ${milestone.assignedUserName}`}
                            size="small"
                            variant="outlined"
                          />
                        )}
                      </Box>
                    </StepLabel>
                  </Step>
                ))}
              </Stepper>
            ) : (
              <Typography>Aucun jalon trouvé pour ce projet</Typography>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setMilestoneDialogOpen(false)}>Fermer</Button>
          </DialogActions>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
          <DialogTitle>Confirmer la suppression</DialogTitle>
          <DialogContent>
            <Typography>
              Êtes-vous sûr de vouloir supprimer le projet{' '}
              <strong>{selectedProject?.nomProjet}</strong>? Cette action est irréversible.
            </Typography>
            {selectedProject?.jalons && selectedProject.jalons.length > 0 && (
              <Alert severity="warning" sx={{ mt: 2 }}>
                Attention: Ce projet contient {selectedProject.jalons.length} jalons qui seront également supprimés.
              </Alert>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDeleteDialogOpen(false)}>Annuler</Button>
            <Button 
              onClick={handleDelete} 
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

export default Projects;