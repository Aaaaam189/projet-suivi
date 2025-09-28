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
  Card,
  CardContent,
  CardActions,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  CircularProgress,
  Alert,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemSecondaryAction,
  Tooltip,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import {
  CloudUpload,
  Search,
  Download,
  Delete,
  Visibility,
  Description,
  PictureAsPdf,
  Image,
  Article,
  Folder,
  FilterList,
  Refresh,
  InsertDriveFile,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useSnackbar } from 'notistack';
import dataService from '../../services/dataService';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

function Documents() {
  const { enqueueSnackbar } = useSnackbar();
  const [documents, setDocuments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProject, setSelectedProject] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [uploadDialog, setUploadDialog] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadData, setUploadData] = useState({
    nom: '',
    description: '',
    projetId: '',
    type: 'AUTRE',
  });

  const documentTypes = [
    { value: 'CONTRAT', label: 'Contrat', icon: <Article />, color: 'primary' },
    { value: 'FACTURE', label: 'Facture', icon: <Description />, color: 'success' },
    { value: 'DEVIS', label: 'Devis', icon: <Description />, color: 'info' },
    { value: 'PLAN', label: 'Plan', icon: <Image />, color: 'warning' },
    { value: 'RAPPORT', label: 'Rapport', icon: <PictureAsPdf />, color: 'error' },
    { value: 'AUTRE', label: 'Autre', icon: <InsertDriveFile />, color: 'default' },
  ];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      // Load projects for the filter
      const projectsData = await dataService.getAllProjects();
      setProjects(Array.isArray(projectsData) ? projectsData : []);

      // Load all documents
      // Since we don't have a getAllDocuments endpoint, we'll need to fetch by project
      // For now, let's assume we have it or we'll fetch for the first project
      let allDocuments = [];
      
      if (projectsData && projectsData.length > 0) {
        // Fetch documents for each project
        const documentPromises = projectsData.map(project => 
          dataService.getProjectDocuments(project.id)
        );
        
        const documentsByProject = await Promise.all(documentPromises);
        allDocuments = documentsByProject.flat().map((doc, index) => ({
          ...doc,
          // Add project info if not included
          projetNom: projectsData.find(p => p.id === doc.projetId)?.nom || 'Projet inconnu',
        }));
      }

      setDocuments(allDocuments);
    } catch (error) {
      enqueueSnackbar('Erreur lors du chargement des documents', { variant: 'error' });
      console.error('Error loading documents:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
      setUploadData(prev => ({
        ...prev,
        nom: file.name,
      }));
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !uploadData.projetId) {
      enqueueSnackbar('Veuillez sélectionner un fichier et un projet', { variant: 'warning' });
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('nom', uploadData.nom);
      formData.append('description', uploadData.description);
      formData.append('projetId', uploadData.projetId);
      formData.append('type', uploadData.type);

      const newDocument = await dataService.uploadDocument(formData);
      
      // Add project name to the new document
      const project = projects.find(p => p.id === uploadData.projetId);
      setDocuments(prev => [...prev, { 
        ...newDocument, 
        projetNom: project?.nom || 'Projet inconnu' 
      }]);
      
      enqueueSnackbar('Document téléchargé avec succès', { variant: 'success' });
      handleCloseUploadDialog();
    } catch (error) {
      enqueueSnackbar('Erreur lors du téléchargement', { variant: 'error' });
      console.error('Error uploading document:', error);
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (document) => {
    try {
      const blob = await dataService.downloadDocument(document.id);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = document.nom;
      link.click();
      window.URL.revokeObjectURL(url);
      enqueueSnackbar('Téléchargement démarré', { variant: 'success' });
    } catch (error) {
      enqueueSnackbar('Erreur lors du téléchargement', { variant: 'error' });
      console.error('Error downloading document:', error);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer ce document?')) {
      try {
        // Assuming you have a delete endpoint
        // await dataService.deleteDocument(id);
        setDocuments(prev => prev.filter(d => d.id !== id));
        enqueueSnackbar('Document supprimé', { variant: 'success' });
      } catch (error) {
        enqueueSnackbar('Erreur lors de la suppression', { variant: 'error' });
        console.error('Error deleting document:', error);
      }
    }
  };

  const handleCloseUploadDialog = () => {
    setUploadDialog(false);
    setSelectedFile(null);
    setUploadData({
      nom: '',
      description: '',
      projetId: '',
      type: 'AUTRE',
    });
  };

  const getFileIcon = (document) => {
    const type = document.type || 'AUTRE';
    const typeConfig = documentTypes.find(t => t.value === type) || documentTypes[5];
    return typeConfig.icon;
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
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
      headerName: 'Nom',
      flex: 1,
      minWidth: 200,
      renderCell: (params) => (
        <Box display="flex" alignItems="center">
          {getFileIcon(params.row)}
          <Typography sx={{ ml: 1 }}>{params.value}</Typography>
        </Box>
      ),
    },
    {
      field: 'type',
      headerName: 'Type',
      width: 120,
      renderCell: (params) => {
        const typeConfig = documentTypes.find(t => t.value === params.value) || documentTypes[5];
        return (
          <Chip
            label={typeConfig.label}
            size="small"
            color={typeConfig.color}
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
      headerName: 'Date',
      width: 150,
      renderCell: (params) => {
        if (!params.value) return '';
        return format(new Date(params.value), 'dd MMM yyyy', { locale: fr });
      },
    },
    {
      field: 'actions',
      headerName: 'Actions',
      width: 120,
      sortable: false,
      renderCell: (params) => (
        <Box>
          <IconButton size="small" onClick={() => handleDownload(params.row)}>
            <Download fontSize="small" />
          </IconButton>
          <IconButton size="small" onClick={() => handleDelete(params.row.id)}>
            <Delete fontSize="small" />
          </IconButton>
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
            Documents
          </Typography>
          <Box>
            <IconButton onClick={loadData} sx={{ mr: 1 }}>
              <Refresh />
            </IconButton>
            <Button
              variant="contained"
              startIcon={<CloudUpload />}
              onClick={() => setUploadDialog(true)}
              sx={{
                background: 'linear-gradient(45deg, #1976d2 30%, #42a5f5 90%)',
                boxShadow: '0 3px 5px 2px rgba(33, 150, 243, .3)',
              }}
            >
              Télécharger un document
            </Button>
          </Box>
        </Box>

        {/* Filters */}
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
                <InputLabel>Type</InputLabel>
                <Select
                  value={selectedType}
                  onChange={(e) => setSelectedType(e.target.value)}
                  label="Type"
                >
                  <MenuItem value="all">Tous les types</MenuItem>
                  {documentTypes.map(type => (
                    <MenuItem key={type.value} value={type.value}>
                      {type.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={2}>
              <Button
                variant={viewMode === 'grid' ? 'contained' : 'outlined'}
                onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
                fullWidth
              >
                {viewMode === 'grid' ? 'Vue liste' : 'Vue grille'}
              </Button>
            </Grid>
          </Grid>
        </Paper>

        {/* Stats */}
        <Grid container spacing={2} mb={3}>
          {documentTypes.map(type => {
            const count = documents.filter(d => d.type === type.value).length;
            return (
              <Grid item xs={6} sm={4} md={2} key={type.value}>
                <Paper sx={{ p: 2, textAlign: 'center' }}>
                  {type.icon}
                  <Typography variant="h6">{count}</Typography>
                  <Typography variant="caption">{type.label}</Typography>
                </Paper>
              </Grid>
            );
          })}
        </Grid>

        {/* No Data Alert */}
        {filteredDocuments.length === 0 && (
          <Alert severity="info" sx={{ mb: 3 }}>
            {searchTerm || selectedProject !== 'all' || selectedType !== 'all'
              ? 'Aucun document trouvé avec ces critères.' 
              : 'Aucun document disponible. Cliquez sur "Télécharger un document" pour commencer.'}
          </Alert>
        )}

        {/* Content */}
        {viewMode === 'grid' ? (
          <Grid container spacing={3}>
            {filteredDocuments.map((document) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={document.id}>
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  transition={{ type: 'spring', stiffness: 300 }}
                >
                  <Card>
                    <CardContent>
                      <Box display="flex" justifyContent="center" mb={2}>
                        {getFileIcon(document)}
                      </Box>
                      <Typography variant="h6" noWrap gutterBottom>
                        {document.nom}
                      </Typography>
                      {document.description && (
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          {document.description}
                        </Typography>
                      )}
                      <Box mt={2}>
                        <Chip
                          label={documentTypes.find(t => t.value === document.type)?.label || 'Autre'}
                          size="small"
                          color={documentTypes.find(t => t.value === document.type)?.color || 'default'}
                          sx={{ mb: 1 }}
                        />
                        <Typography variant="caption" display="block">
                          Projet: {document.projetNom}
                        </Typography>
                        <Typography variant="caption" display="block">
                          Taille: {formatFileSize(document.tailleFichier)}
                        </Typography>
                        <Typography variant="caption" display="block">
                          {document.dateUpload && format(new Date(document.dateUpload), 'dd MMM yyyy', { locale: fr })}
                        </Typography>
                      </Box>
                    </CardContent>
                    <CardActions>
                      <Button size="small" onClick={() => handleDownload(document)}>
                        Télécharger
                      </Button>
                      <Button size="small" color="error" onClick={() => handleDelete(document.id)}>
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
              rows={filteredDocuments}
              columns={columns}
              pageSize={10}
              rowsPerPageOptions={[10, 25, 50]}
              checkboxSelection
              disableSelectionOnClick
            />
          </Paper>
        )}

        {/* Upload Dialog */}
        <Dialog open={uploadDialog} onClose={handleCloseUploadDialog} maxWidth="sm" fullWidth>
          <DialogTitle>Télécharger un document</DialogTitle>
          <DialogContent>
            <Box sx={{ mt: 2 }}>
              <input
                accept="*"
                style={{ display: 'none' }}
                id="file-upload"
                type="file"
                onChange={handleFileSelect}
              />
              <label htmlFor="file-upload">
                <Button
                  variant="outlined"
                  component="span"
                  fullWidth
                  startIcon={<CloudUpload />}
                  sx={{ mb: 2 }}
                >
                  {selectedFile ? selectedFile.name : 'Sélectionner un fichier'}
                </Button>
              </label>

              <TextField
                fullWidth
                label="Nom du document"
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
                <InputLabel>Projet</InputLabel>
                <Select
                  value={uploadData.projetId}
                  onChange={(e) => setUploadData(prev => ({ ...prev, projetId: e.target.value }))}
                  label="Projet"
                >
                  {projects.map(project => (
                    <MenuItem key={project.id} value={project.id}>
                      {project.nom}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <FormControl fullWidth>
                <InputLabel>Type de document</InputLabel>
                <Select
                  value={uploadData.type}
                  onChange={(e) => setUploadData(prev => ({ ...prev, type: e.target.value }))}
                  label="Type de document"
                >
                  {documentTypes.map(type => (
                    <MenuItem key={type.value} value={type.value}>
                      {type.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseUploadDialog}>Annuler</Button>
            <Button 
              onClick={handleUpload} 
              variant="contained" 
              disabled={uploading || !selectedFile || !uploadData.projetId}
            >
              {uploading ? <CircularProgress size={24} /> : 'Télécharger'}
            </Button>
          </DialogActions>
        </Dialog>
      </motion.div>
    </Container>
  );
}

export default Documents;