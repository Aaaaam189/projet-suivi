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
  Chip,
  Card,
  CardContent,
  CardActions,
  CircularProgress,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Tabs,
  Tab,
  Tooltip,
  LinearProgress,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import {
  CloudUpload,
  Search,
  Download,
  Delete,
  Visibility,
  Engineering,
  DesignServices,
  Architecture,
  FilterList,
  Refresh,
  InsertDriveFile,
  Image,
  Close,
  CheckCircle,
  Lock,
  Security,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useSnackbar } from 'notistack';
import dataService from '../../services/dataService';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

// Document types specific to technical designs/plans
const TECHNICAL_DOCUMENT_TYPES = [
  { value: 'PLAN_TECHNIQUE', label: 'Plan Technique', icon: <Engineering />, color: 'primary' },
  { value: 'CAHIER_CHARGES', label: 'Cahier des Charges', icon: <DesignServices />, color: 'secondary' },
  { value: 'DESIGN', label: 'Design', icon: <Architecture />, color: 'info' },
  { value: 'SCHEMA', label: 'Schéma', icon: <Image />, color: 'warning' },
  { value: 'AUTRE', label: 'Autre Document Technique', icon: <InsertDriveFile />, color: 'default' },
];

// Supported file types for preview
const PREVIEWABLE_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg', 'image/gif'];
const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB

function Documents() {
  const { enqueueSnackbar } = useSnackbar();
  const [documents, setDocuments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProject, setSelectedProject] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [activeTab, setActiveTab] = useState(0);
  const [uploadDialog, setUploadDialog] = useState(false);
  const [previewDialog, setPreviewDialog] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [documentToDelete, setDocumentToDelete] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadData, setUploadData] = useState({
    nom: '',
    description: '',
    projetId: '',
    type: 'PLAN_TECHNIQUE',
  });
  const [authError, setAuthError] = useState(false);
  const [userRole, setUserRole] = useState(null);
  const [eligibleProjects, setEligibleProjects] = useState([]);

  useEffect(() => {
    getCurrentUserRole();
    loadData();
  }, []);

  const getCurrentUserRole = async () => {
    try {
      const user = await dataService.getCurrentUser();
      setUserRole(user?.role || 'USER');
    } catch (error) {
      console.error('Error getting user role:', error);
      setUserRole('USER');
    }
  };

  const hasUploadPermission = () => {
    return userRole === 'ROLE_CHEF_PROJET' || userRole === 'ROLE_ADMIN';
  };

  const hasDeletePermission = () => {
    return userRole === 'ROLE_CHEF_PROJET' || userRole === 'ROLE_ADMIN';
  };

  const loadProjectsWithMilestones = async (projectsData) => {
    const projectsWithMilestones = [];
    
    for (const project of projectsData) {
      try {
        const milestones = await dataService.getProjectMilestones(project.id);
        const plansArticlesMilestone = milestones.find(m => m.type === 'PLANS_ARTICLES');
        
        // A project is eligible if it has a PLANS_ARTICLES milestone that is EN_COURS
        if (plansArticlesMilestone) {
          projectsWithMilestones.push({
            ...project,
            plansArticlesMilestone,
            isEligible: plansArticlesMilestone.statut === 'EN_COURS'
          });
        }
      } catch (error) {
        console.error(`Error loading milestones for project ${project.id}:`, error);
        // If we can't load milestones, assume project is not eligible
        projectsWithMilestones.push({
          ...project,
          isEligible: false
        });
      }
    }
    
    return projectsWithMilestones;
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setAuthError(false);
    try {
      console.log('Starting data load...');
      
      // Load projects first
      const projectsData = await dataService.getAllProjects();
      console.log('Projects loaded:', projectsData?.length || 0);

      // Load eligible projects with milestones
      const projectsWithMilestones = await loadProjectsWithMilestones(projectsData);
      setEligibleProjects(projectsWithMilestones);

      // Load documents using the same approach as your original working code
      let allDocuments = [];
      
      if (projectsData && projectsData.length > 0) {
        // Fetch documents for each project (this works in your original code)
        const documentPromises = projectsData.map(project => 
          dataService.getProjectDocuments(project.id)
        );
        
        const documentsByProject = await Promise.all(documentPromises);
        allDocuments = documentsByProject.flat().map((doc, index) => ({
          ...doc,
          projetNom: projectsData.find(p => p.id === doc.projetId)?.nom || 'Projet inconnu',
          canPreview: PREVIEWABLE_TYPES.includes(doc.mimeType),
        }));
      }

      setProjects(Array.isArray(projectsData) ? projectsData : []);
      
      // Filter for technical documents
      const technicalDocuments = allDocuments.filter(doc => 
        doc && (
          doc.type === 'PLAN_TECHNIQUE' || 
          doc.type === 'CAHIER_CHARGES' || 
          doc.type === 'DESIGN' ||
          doc.type === 'SCHEMA' ||
          doc.type === 'AUTRE'
        )
      );

      setDocuments(technicalDocuments);
      console.log('Data load completed successfully. Documents:', technicalDocuments.length);

    } catch (error) {
      console.error('Error loading data:', error);
      if (error.response?.status === 401 || error.response?.status === 403) {
        setAuthError(true);
        enqueueSnackbar('Erreur d\'authentification. Veuillez vous reconnecter.', { variant: 'error' });
      } else {
        enqueueSnackbar('Erreur lors du chargement des documents', { variant: 'error' });
      }
    } finally {
      setLoading(false);
    }
  }, [enqueueSnackbar]);

  const getEligibleProjectsForCreation = () => {
    return eligibleProjects.filter(project => project.isEligible);
  };

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    if (file.size > MAX_FILE_SIZE) {
      enqueueSnackbar('Fichier trop volumineux (max 100MB)', { variant: 'error' });
      return;
    }

    const allowedTypes = [
      'application/pdf',
      'image/png', 'image/jpeg', 'image/jpg', 'image/gif',
      'application/dxf', 'application/octet-stream'
    ];
    
    if (!allowedTypes.includes(file.type) && !file.name.toLowerCase().endsWith('.dxf')) {
      enqueueSnackbar('Type de fichier non supporté. Utilisez PDF, images ou DXF.', { variant: 'warning' });
      return;
    }

    setSelectedFile(file);
    setUploadData(prev => ({
      ...prev,
      nom: file.name.replace(/\.[^/.]+$/, ""),
    }));
  };

  const handleUpload = async () => {
    if (!selectedFile || !uploadData.projetId) {
      enqueueSnackbar('Veuillez sélectionner un fichier et un projet', { variant: 'warning' });
      return;
    }

    if (!hasUploadPermission()) {
      enqueueSnackbar('Vous n\'avez pas les permissions pour uploader des documents', { variant: 'error' });
      return;
    }

    setUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      
      const documentDto = {
        nom: uploadData.nom || selectedFile.name,
        description: uploadData.description,
        projetId: parseInt(uploadData.projetId),
        type: uploadData.type,
      };
      
      formData.append('document', new Blob([JSON.stringify(documentDto)], {
        type: 'application/json'
      }));
      formData.append('file', selectedFile);

      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      const newDocument = await dataService.uploadDocument(formData);
      
      clearInterval(progressInterval);
      setUploadProgress(100);

      const project = projects.find(p => p.id === parseInt(uploadData.projetId));
      const enhancedDocument = { 
        ...newDocument, 
        projetNom: project?.nom || 'Projet inconnu',
        canPreview: PREVIEWABLE_TYPES.includes(newDocument.mimeType),
      };

      setDocuments(prev => [...prev, enhancedDocument]);
      enqueueSnackbar('Document téléchargé avec succès', { variant: 'success' });
      
      setTimeout(() => {
        handleCloseUploadDialog();
      }, 500);

    } catch (error) {
      console.error('Upload error:', error);
      if (error.response?.status === 401 || error.response?.status === 403) {
        setAuthError(true);
        enqueueSnackbar('Erreur d\'authentification. Veuillez vous reconnecter.', { variant: 'error' });
      } else {
        enqueueSnackbar(
          error.response?.data?.error || 'Erreur lors du téléchargement', 
          { variant: 'error' }
        );
      }
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDownload = async (doc) => {
    try {
      const blob = await dataService.downloadDocument(doc.id);
      const url = window.URL.createObjectURL(blob);
      
      // Create a temporary anchor element for download
      const link = document.createElement('a');
      link.href = url;
      link.download = doc.nom + getFileExtension(doc);
      document.body.appendChild(link); // Append to body
      link.click();
      document.body.removeChild(link); // Clean up
      window.URL.revokeObjectURL(url);
      
      enqueueSnackbar('Téléchargement démarré', { variant: 'success' });
    } catch (error) {
      console.error('Download error:', error);
      if (error.response?.status === 401 || error.response?.status === 403) {
        setAuthError(true);
        enqueueSnackbar('Erreur d\'authentification. Veuillez vous reconnecter.', { variant: 'error' });
      } else {
        enqueueSnackbar('Erreur lors du téléchargement', { variant: 'error' });
      }
    }
  };

  const handlePreview = async (document) => {
    try {
      setSelectedDocument(document);
      setPreviewDialog(true);
    } catch (error) {
      console.error('Preview error:', error);
      enqueueSnackbar('Erreur lors de l\'ouverture de l\'aperçu', { variant: 'error' });
    }
  };

  const handleDeleteClick = (document) => {
    if (!hasDeletePermission()) {
      enqueueSnackbar('Vous n\'avez pas les permissions pour supprimer des documents', { variant: 'error' });
      return;
    }
    setDocumentToDelete(document);
    setDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    if (!documentToDelete) return;

    try {
      await dataService.deleteDocument(documentToDelete.id);
      setDocuments(prev => prev.filter(d => d.id !== documentToDelete.id));
      enqueueSnackbar('Document supprimé avec succès', { variant: 'success' });
    } catch (error) {
      console.error('Delete error:', error);
      if (error.response?.status === 401 || error.response?.status === 403) {
        setAuthError(true);
        enqueueSnackbar('Erreur d\'authentification. Veuillez vous reconnecter.', { variant: 'error' });
      } else {
        enqueueSnackbar('Erreur lors de la suppression du document', { variant: 'error' });
      }
    } finally {
      setDeleteDialog(false);
      setDocumentToDelete(null);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteDialog(false);
    setDocumentToDelete(null);
  };

  const handleCloseUploadDialog = () => {
    setUploadDialog(false);
    setSelectedFile(null);
    setUploadProgress(0);
    setUploadData({
      nom: '',
      description: '',
      projetId: '',
      type: 'PLAN_TECHNIQUE',
    });
  };

  const handleClosePreviewDialog = () => {
    setPreviewDialog(false);
    setSelectedDocument(null);
  };

  const getFileIcon = (document) => {
    const typeConfig = TECHNICAL_DOCUMENT_TYPES.find(t => t.value === document.type) || TECHNICAL_DOCUMENT_TYPES[4];
    return typeConfig.icon;
  };

  const getFileExtension = (document) => {
    if (document.mimeType === 'application/pdf') return '.pdf';
    if (document.mimeType?.startsWith('image/')) return '.png';
    if (document.cheminFichier?.toLowerCase().includes('.dxf')) return '.dxf';
    return '';
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const RenderFilePreview = ({ document }) => {
    const [previewUrl, setPreviewUrl] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
      const loadPreview = async () => {
        try {
          setLoading(true);
          const blob = await dataService.downloadDocument(document.id);
          const url = window.URL.createObjectURL(blob);
          setPreviewUrl(url);
          setError(false);
        } catch (err) {
          console.error('Error loading preview:', err);
          setError(true);
        } finally {
          setLoading(false);
        }
      };

      if (document) {
        loadPreview();
      }

      return () => {
        if (previewUrl) {
          window.URL.revokeObjectURL(previewUrl);
        }
      };
    }, [document]);

    if (loading) {
      return (
        <Box display="flex" justifyContent="center" alignItems="center" height="200px">
          <CircularProgress />
          <Typography sx={{ ml: 2 }}>Chargement de l'aperçu...</Typography>
        </Box>
      );
    }

    if (error) {
      return (
        <Alert severity="error" sx={{ mt: 2 }}>
          Impossible de charger l'aperçu. Veuillez télécharger le fichier.
        </Alert>
      );
    }

    if (document.mimeType === 'application/pdf') {
      return (
        <Box sx={{ width: '100%', height: '600px' }}>
          <iframe
            src={previewUrl}
            width="100%"
            height="100%"
            style={{ border: 'none' }}
            title={document.nom}
          />
        </Box>
      );
    }

    if (document.mimeType?.startsWith('image/')) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <img
            src={previewUrl}
            alt={document.nom}
            style={{ maxWidth: '100%', maxHeight: '600px', objectFit: 'contain' }}
          />
        </Box>
      );
    }

    return (
      <Alert severity="info" sx={{ mt: 2 }}>
        Aperçu non disponible pour ce type de fichier. Téléchargez le fichier pour le visualiser.
      </Alert>
    );
  };

  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = doc.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          doc.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesProject = selectedProject === 'all' || doc.projetId === parseInt(selectedProject);
    const matchesType = selectedType === 'all' || doc.type === selectedType;
    
    return matchesSearch && matchesProject && matchesType;
  });

  const columns = [
    {
      field: 'nom',
      headerName: 'Nom du Document',
      flex: 1,
      minWidth: 250,
      renderCell: (params) => (
        <Box display="flex" alignItems="center">
          {getFileIcon(params.row)}
          <Box sx={{ ml: 1 }}>
            <Typography variant="body2" fontWeight="medium">
              {params.value}
            </Typography>
            {params.row.description && (
              <Typography variant="caption" color="text.secondary" display="block">
                {params.row.description}
              </Typography>
            )}
          </Box>
        </Box>
      ),
    },
    {
      field: 'type',
      headerName: 'Type',
      width: 150,
      renderCell: (params) => {
        const typeConfig = TECHNICAL_DOCUMENT_TYPES.find(t => t.value === params.value) || TECHNICAL_DOCUMENT_TYPES[4];
        return (
          <Chip
            label={typeConfig.label}
            size="small"
            color={typeConfig.color}
            variant="outlined"
          />
        );
      },
    },
    {
      field: 'projetNom',
      headerName: 'Projet',
      width: 180,
    },
    {
      field: 'tailleFichier',
      headerName: 'Taille',
      width: 100,
      renderCell: (params) => formatFileSize(params.value),
    },
    {
      field: 'dateUpload',
      headerName: 'Date Ajout',
      width: 150,
      renderCell: (params) => {
        if (!params.value) return '';
        return format(new Date(params.value), 'dd/MM/yy', { locale: fr });
      },
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 150,
      sortable: false,
      renderCell: (params) => (
        <Box>
          <Tooltip title="Aperçu">
            <span>
              <IconButton 
                size="small" 
                onClick={() => handlePreview(params.row)}
                disabled={!params.row.canPreview}
              >
                <Visibility fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Télécharger">
            <IconButton size="small" onClick={() => handleDownload(params.row)}>
              <Download fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip title={hasDeletePermission() ? "Supprimer" : "Permission requise"}>
            <span>
              <IconButton 
                size="small" 
                onClick={() => handleDeleteClick(params.row)}
                disabled={!hasDeletePermission()}
              >
                <Delete fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        </Box>
      ),
    },
  ];

  if (authError) {
    return (
      <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
        <Alert severity="error" sx={{ mb: 3 }}>
          <Typography variant="h6">Erreur d'authentification</Typography>
          <Typography>
            Vous n'êtes pas autorisé à accéder aux documents. Veuillez vous reconnecter ou contacter votre administrateur.
          </Typography>
          <Button 
            onClick={() => window.location.href = '/login'} 
            sx={{ mt: 1 }}
            variant="contained"
          >
            Se connecter
          </Button>
        </Alert>
      </Container>
    );
  }

  if (loading) {
    return (
      <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress />
          <Typography sx={{ ml: 2 }}>Chargement des documents...</Typography>
        </Box>
      </Container>
    );
  }

  const eligibleProjectsForCreation = getEligibleProjectsForCreation();

  return (
    <Container maxWidth="xl" sx={{ mt: 4, mb: 4 }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Box>
            <Typography variant="h4" fontWeight="bold" gutterBottom>
              Documents Techniques
            </Typography>
            <Typography variant="subtitle1" color="text.secondary">
              Gestion des plans, designs et documents techniques
            </Typography>
          </Box>
          <Box display="flex" alignItems="center" gap={1}>
            {userRole && (
              <Chip 
                icon={<Security />} 
                label={`Role: ${userRole.replace('ROLE_', '')}`} 
                size="small" 
                variant="outlined" 
              />
            )}
            <Tooltip title="Actualiser">
              <IconButton onClick={loadData}>
                <Refresh />
              </IconButton>
            </Tooltip>
            <Tooltip title={hasUploadPermission() ? "Ajouter un nouveau document" : "Permission chef de projet ou admin requise"}>
              <span>
                <Button
                  variant="contained"
                  startIcon={<CloudUpload />}
                  onClick={() => setUploadDialog(true)}
                  disabled={!hasUploadPermission()}
                >
                  Nouveau Document
                </Button>
              </span>
            </Tooltip>
          </Box>
        </Box>

        {!hasUploadPermission() && (
          <Alert severity="info" sx={{ mb: 3 }}>
            <Typography variant="body2">
              <strong>Permissions limitées:</strong> Vous pouvez visualiser et télécharger les documents, 
              mais seuls les chefs de projet et administrateurs peuvent ajouter ou supprimer des documents.
            </Typography>
          </Alert>
        )}

        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography color="text.secondary" gutterBottom variant="body2">
                      Total Documents
                    </Typography>
                    <Typography variant="h6">
                      {documents.length}
                    </Typography>
                  </Box>
                  <Engineering color="primary" />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography color="text.secondary" gutterBottom variant="body2">
                      Projets
                    </Typography>
                    <Typography variant="h6">
                      {projects.length}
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
                    <Typography color="text.secondary" gutterBottom variant="body2">
                      Projets éligibles
                    </Typography>
                    <Typography variant="h6">
                      {eligibleProjectsForCreation.length}
                    </Typography>
                  </Box>
                  <CheckCircle color="success" />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Paper sx={{ p: 2, mb: 3 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                variant="outlined"
                placeholder="Rechercher un document..."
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
                <InputLabel>Projet</InputLabel>
                <Select
                  value={selectedProject}
                  onChange={(e) => setSelectedProject(e.target.value)}
                  label="Projet"
                >
                  <MenuItem value="all">Tous les projets</MenuItem>
                  {projects.map(project => (
                    <MenuItem key={project.id} value={project.id}>
                      {project.nom}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={3}>
              <FormControl fullWidth>
                <InputLabel>Type de document</InputLabel>
                <Select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  label="Type de document"
                >
                  <MenuItem value="all">Tous les types</MenuItem>
                  {TECHNICAL_DOCUMENT_TYPES.map(type => (
                    <MenuItem key={type.value} value={type.value}>
                      {type.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={2}>
              <Button
                startIcon={<FilterList />}
                onClick={() => {
                  setSelectedProject('all');
                  setSelectedType('all');
                  setSearchTerm('');
                }}
                fullWidth
              >
                Réinitialiser
              </Button>
            </Grid>
          </Grid>
        </Paper>

        <Paper>
          <Tabs value={activeTab} onChange={(e, newValue) => setActiveTab(newValue)}>
            <Tab label={`Vue Grille (${filteredDocuments.length})`} />
            <Tab label="Vue Tableau" />
          </Tabs>

          {activeTab === 0 && (
            <Box sx={{ p: 2 }}>
              {filteredDocuments.length === 0 ? (
                <Alert severity="info">
                  Aucun document technique trouvé. {hasUploadPermission() ? 'Cliquez sur "Nouveau Document" pour ajouter votre premier document.' : 'Aucun document disponible.'}
                </Alert>
              ) : (
                <Grid container spacing={3}>
                  {filteredDocuments.map((document) => (
                    <Grid item xs={12} sm={6} md={4} key={document.id}>
                      <motion.div
                        whileHover={{ scale: 1.02 }}
                        transition={{ type: 'spring', stiffness: 300 }}
                      >
                        <Card>
                          <CardContent>
                            <Box display="flex" justifyContent="space-between" alignItems="start" mb={2}>
                              <Box display="flex" alignItems="center">
                                {getFileIcon(document)}
                                <Typography variant="h6" sx={{ ml: 1 }} noWrap>
                                  {document.nom}
                                </Typography>
                              </Box>
                              <Chip
                                label={TECHNICAL_DOCUMENT_TYPES.find(t => t.value === document.type)?.label}
                                size="small"
                                color={TECHNICAL_DOCUMENT_TYPES.find(t => t.value === document.type)?.color}
                              />
                            </Box>
                            
                            {document.description && (
                              <Typography variant="body2" color="text.secondary" gutterBottom>
                                {document.description}
                              </Typography>
                            )}

                            <Box sx={{ mt: 2 }}>
                              <Typography variant="caption" display="block" color="text.secondary">
                                <strong>Projet:</strong> {document.projetNom}
                              </Typography>
                              <Typography variant="caption" display="block" color="text.secondary">
                                <strong>Taille:</strong> {formatFileSize(document.tailleFichier)}
                              </Typography>
                              <Typography variant="caption" display="block" color="text.secondary">
                                <strong>Ajouté le:</strong> {document.dateUpload && format(new Date(document.dateUpload), 'dd/MM/yyyy', { locale: fr })}
                              </Typography>
                            </Box>
                          </CardContent>
                          <CardActions>
                            <Tooltip title={document.canPreview ? "Aperçu" : "Aperçu non disponible"}>
                              <span>
                                <Button 
                                  size="small" 
                                  startIcon={<Visibility />}
                                  onClick={() => handlePreview(document)}
                                  disabled={!document.canPreview}
                                >
                                  Aperçu
                                </Button>
                              </span>
                            </Tooltip>
                            <Button size="small" onClick={() => handleDownload(document)}>
                              Télécharger
                            </Button>
                            <Tooltip title={hasDeletePermission() ? "Supprimer" : "Permission requise"}>
                              <span>
                                <Button 
                                  size="small" 
                                  color="error" 
                                  onClick={() => handleDeleteClick(document)}
                                  disabled={!hasDeletePermission()}
                                >
                                  Supprimer
                                </Button>
                              </span>
                            </Tooltip>
                          </CardActions>
                        </Card>
                      </motion.div>
                    </Grid>
                  ))}
                </Grid>
              )}
            </Box>
          )}

          {activeTab === 1 && (
            <Box sx={{ height: 600, width: '100%' }}>
              <DataGrid
                rows={filteredDocuments}
                columns={columns}
                pageSize={10}
                rowsPerPageOptions={[10, 25, 50]}
                checkboxSelection={false}
                disableSelectionOnClick
              />
            </Box>
          )}
        </Paper>

        {/* Upload Dialog */}
        <Dialog open={uploadDialog} onClose={handleCloseUploadDialog} maxWidth="sm" fullWidth>
          <DialogTitle>
            <Box display="flex" alignItems="center">
              <CloudUpload sx={{ mr: 1 }} />
              Ajouter un Document Technique
            </Box>
          </DialogTitle>
          <DialogContent>
            <Box sx={{ mt: 2 }}>
              <input
                accept=".pdf,.dxf,.png,.jpg,.jpeg,.gif"
                style={{ display: 'none' }}
                id="technical-file-upload"
                type="file"
                onChange={handleFileSelect}
              />
              <label htmlFor="technical-file-upload">
                <Button
                  variant="outlined"
                  component="span"
                  fullWidth
                  startIcon={<CloudUpload />}
                  sx={{ mb: 2, height: 100 }}
                >
                  {selectedFile ? (
                    <Box textAlign="center">
                      <CheckCircle color="success" />
                      <Typography variant="body2">{selectedFile.name}</Typography>
                      <Typography variant="caption">
                        {formatFileSize(selectedFile.size)}
                      </Typography>
                    </Box>
                  ) : (
                    <Box textAlign="center">
                      <Typography variant="body2">Cliquez pour sélectionner un fichier</Typography>
                      <Typography variant="caption" display="block">
                        PDF, DXF, PNG, JPG, GIF (max 100MB)
                      </Typography>
                    </Box>
                  )}
                </Button>
              </label>

              {uploading && (
                <Box sx={{ mb: 2 }}>
                  <LinearProgress 
                    variant="determinate" 
                    value={uploadProgress} 
                    sx={{ mb: 1 }}
                  />
                  <Typography variant="caption" align="center" display="block">
                    Téléchargement en cours... {uploadProgress}%
                  </Typography>
                </Box>
              )}

              <TextField
                fullWidth
                label="Nom du document *"
                value={uploadData.nom}
                onChange={(e) => setUploadData(prev => ({ ...prev, nom: e.target.value }))}
                sx={{ mb: 2 }}
              />

              <TextField
                fullWidth
                label="Description"
                multiline
                rows={2}
                value={uploadData.description}
                onChange={(e) => setUploadData(prev => ({ ...prev, description: e.target.value }))}
                sx={{ mb: 2 }}
              />

              <FormControl fullWidth sx={{ mb: 2 }}>
                <InputLabel>Projet *</InputLabel>
                <Select
                  value={uploadData.projetId}
                  onChange={(e) => setUploadData(prev => ({ ...prev, projetId: e.target.value }))}
                  label="Projet *"
                >
                  {eligibleProjectsForCreation.length === 0 ? (
                    <MenuItem disabled>
                      Aucun projet éligible
                    </MenuItem>
                  ) : (
                    eligibleProjectsForCreation.map(project => (
                      <MenuItem key={project.id} value={project.id}>
                        <Box>
                          <Typography>{project.nom || project.referenceProjet || `Projet ${project.id}`}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            Jalon Plans/Articles: {project.plansArticlesMilestone?.statut || 'Non défini'}
                          </Typography>
                        </Box>
                      </MenuItem>
                    ))
                  )}
                </Select>
                {eligibleProjectsForCreation.length === 0 && (
                  <Alert severity="warning" sx={{ mt: 1 }}>
                    Aucun projet n'est éligible pour ajouter des documents techniques. 
                    Vérifiez que les projets ont le jalon "Plans/Articles" en cours.
                  </Alert>
                )}
              </FormControl>

              <FormControl fullWidth>
                <InputLabel>Type de document *</InputLabel>
                <Select
                  value={uploadData.type}
                  onChange={(e) => setUploadData(prev => ({ ...prev, type: e.target.value }))}
                  label="Type de document *"
                >
                  {TECHNICAL_DOCUMENT_TYPES.map(type => (
                    <MenuItem key={type.value} value={type.value}>
                      <Box display="flex" alignItems="center">
                        {type.icon}
                        <Typography sx={{ ml: 1 }}>{type.label}</Typography>
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseUploadDialog} disabled={uploading}>
              Annuler
            </Button>
            <Button 
              onClick={handleUpload} 
              variant="contained" 
              disabled={uploading || !selectedFile || !uploadData.projetId || !uploadData.nom || !hasUploadPermission() || eligibleProjectsForCreation.length === 0}
              startIcon={uploading ? <CircularProgress size={20} /> : <CloudUpload />}
            >
              {uploading ? 'Téléchargement...' : 'Ajouter le Document'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Preview Dialog */}
        <Dialog 
          open={previewDialog} 
          onClose={handleClosePreviewDialog} 
          maxWidth="lg" 
          fullWidth
        >
          <DialogTitle>
            <Box display="flex" justifyContent="space-between" alignItems="center">
              <Box display="flex" alignItems="center">
                {selectedDocument && getFileIcon(selectedDocument)}
                <Typography variant="h6" sx={{ ml: 1 }}>
                  {selectedDocument?.nom}
                </Typography>
              </Box>
              <IconButton onClick={handleClosePreviewDialog}>
                <Close />
              </IconButton>
            </Box>
          </DialogTitle>
          <DialogContent>
            {selectedDocument && <RenderFilePreview document={selectedDocument} />}
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClosePreviewDialog}>
              Fermer
            </Button>
            {selectedDocument && (
              <Button 
                variant="contained" 
                startIcon={<Download />}
                onClick={() => handleDownload(selectedDocument)}
              >
                Télécharger
              </Button>
            )}
          </DialogActions>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialog} onClose={handleDeleteCancel} maxWidth="sm" fullWidth>
          <DialogTitle>
            <Box display="flex" alignItems="center">
              <Delete color="error" sx={{ mr: 1 }} />
              Confirmer la suppression
            </Box>
          </DialogTitle>
          <DialogContent>
            <Typography>
              Êtes-vous sûr de vouloir supprimer le document <strong>"{documentToDelete?.nom}"</strong> ?
            </Typography>
            <Alert severity="warning" sx={{ mt: 2 }}>
              Cette action est irréversible. Le document sera définitivement supprimé du système.
            </Alert>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleDeleteCancel}>
              Annuler
            </Button>
            <Button 
              onClick={handleDeleteConfirm} 
              variant="contained" 
              color="error"
              startIcon={<Delete />}
            >
              Confirmer la suppression
            </Button>
          </DialogActions>
        </Dialog>
      </motion.div>
    </Container>
  );
}

export default Documents;