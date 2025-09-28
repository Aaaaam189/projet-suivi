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
} from '@mui/material';
import {
  ArrowBack,
  Edit,
  CheckCircle,
  Schedule,
  Assignment,
} from '@mui/icons-material';
import { motion } from 'framer-motion';

function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tabValue, setTabValue] = useState(0);
  const [project, setProject] = useState(null);
  const [jalons, setJalons] = useState([]);

  useEffect(() => {
    // Fetch project details
    // Mock data for now
    setProject({
      id: 1,
      referenceProjet: 'PRJ-2025-001',
      nomProjet: 'Migration ERP Client A',
      clientNom: 'Client A',
      chefProjetNom: 'Jean Dupont',
      statut: 'EN_COURS',
      progressionPourcentage: 65,
      description: 'Migration complète du système ERP vers la nouvelle version cloud.',
      dateCreation: '2025-01-15',
      dateDebutPrevue: '2025-02-01',
      dateFinPrevue: '2025-10-15',
    });

    setJalons([
      { id: 1, nom: 'Saisie de la commande', statut: 'VALIDE', ordre: 1, description: 'Commande client enregistrée' },
      { id: 2, nom: 'Saisie de la nomenclature', statut: 'VALIDE', ordre: 2, description: 'Liste des pièces définie' },
      { id: 3, nom: 'Saisie des bons de commande', statut: 'VALIDE', ordre: 3, description: 'Commandes fournisseurs créées' },
      { id: 4, nom: 'Réception des articles', statut: 'EN_COURS', ordre: 4, description: 'En attente de livraison' },
      { id: 5, nom: 'Plans des articles', statut: 'NON_DEMARRE', ordre: 5, description: 'Plans techniques à valider' },
      { id: 6, nom: 'Production', statut: 'NON_DEMARRE', ordre: 6, description: 'Fabrication à lancer' },
      { id: 7, nom: 'Expédition', statut: 'NON_DEMARRE', ordre: 7, description: 'Livraison client finale' },
    ]);
  }, [id]);

  const getJalonIcon = (statut) => {
    switch (statut) {
      case 'VALIDE':
        return <CheckCircle color="success" />;
      case 'EN_COURS':
        return <Schedule color="primary" />;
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
      default:
        return 'default';
    }
  };

  if (!project) {
    return (
      <Container>
        <Typography>Chargement...</Typography>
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
              Retour
            </Button>
            <Typography variant="h4" fontWeight="bold">
              {project.nomProjet}
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<Edit />}
            onClick={() => navigate(`/projects/${id}/edit`)}
          >
            Modifier
          </Button>
        </Box>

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
                  <Typography variant="body1" fontWeight="bold">{project.referenceProjet}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Client</Typography>
                  <Typography variant="body1" fontWeight="bold">{project.clientNom}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Chef de projet</Typography>
                  <Typography variant="body1" fontWeight="bold">{project.chefProjetNom}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="body2" color="text.secondary">Statut</Typography>
                  <Chip label={project.statut} color="primary" size="small" />
                </Grid>
                <Grid item xs={12}>
                  <Typography variant="body2" color="text.secondary">Description</Typography>
                  <Typography variant="body1">{project.description}</Typography>
                </Grid>
              </Grid>
            </Paper>

            {/* Tabs */}
            <Paper sx={{ p: 3 }}>
              <Tabs value={tabValue} onChange={(e, v) => setTabValue(v)}>
                <Tab label="Jalons (7)" />
                <Tab label="Nomenclatures" />
                <Tab label="Commandes" />
                <Tab label="Documents" />
              </Tabs>

              {/* Jalons Tab */}
              {tabValue === 0 && (
                <Box sx={{ mt: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    Les 7 jalons du projet
                  </Typography>
                  <Stepper orientation="vertical" activeStep={jalons.findIndex(j => j.statut === 'EN_COURS')}>
                    {jalons.map((jalon) => (
                      <Step key={jalon.id} completed={jalon.statut === 'VALIDE'}>
                        <StepLabel
                          StepIconComponent={() => getJalonIcon(jalon.statut)}
                        >
                          <Typography variant="subtitle1" fontWeight="bold">
                            {jalon.nom}
                          </Typography>
                        </StepLabel>
                        <StepContent>
                          <Typography variant="body2" color="text.secondary">
                            {jalon.description}
                          </Typography>
                          <Box sx={{ mt: 1 }}>
                            <Chip 
                              label={jalon.statut} 
                              color={getJalonColor(jalon.statut)} 
                              size="small" 
                            />
                          </Box>
                        </StepContent>
                      </Step>
                    ))}
                  </Stepper>
                </Box>
              )}

              {/* Other Tabs */}
              {tabValue === 1 && (
                <Box sx={{ mt: 3 }}>
                  <Typography>Nomenclatures du projet</Typography>
                </Box>
              )}
              
              {tabValue === 2 && (
                <Box sx={{ mt: 3 }}>
                  <Typography>Bons de commande</Typography>
                </Box>
              )}
              
              {tabValue === 3 && (
                <Box sx={{ mt: 3 }}>
                  <Typography>Documents du projet</Typography>
                </Box>
              )}
            </Paper>
          </Grid>

          {/* Sidebar */}
          <Grid item xs={12} md={4}>
            {/* Progress Card */}
            <Card sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom>Progression</Typography>
                <Box display="flex" alignItems="center" gap={2}>
                  <LinearProgress
                    variant="determinate"
                    value={project.progressionPourcentage}
                    sx={{ flex: 1, height: 10, borderRadius: 5 }}
                  />
                  <Typography variant="h6" color="primary">
                    {project.progressionPourcentage}%
                  </Typography>
                </Box>
                <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                  {jalons.filter(j => j.statut === 'VALIDE').length} jalons sur 7 complétés
                </Typography>
              </CardContent>
            </Card>

            {/* Dates Card */}
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>Dates clés</Typography>
                <List dense>
                  <ListItem>
                    <ListItemText
                      primary="Date de création"
                      secondary={new Date(project.dateCreation).toLocaleDateString('fr-FR')}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText
                      primary="Début prévu"
                      secondary={new Date(project.dateDebutPrevue).toLocaleDateString('fr-FR')}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText
                      primary="Fin prévue"
                      secondary={new Date(project.dateFinPrevue).toLocaleDateString('fr-FR')}
                    />
                  </ListItem>
                </List>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </motion.div>
    </Container>
  );
}

export default ProjectDetail;