import React, { useState } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Grid,
  TextField,
  Button,
  Avatar,
  Tabs,
  Tab,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
  Divider,
  Switch,
  FormControlLabel,
  Chip,
  IconButton,
} from '@mui/material';
import {
  Person,
  Email,
  Phone,
  Lock,
  Save,
  Edit,
  Business,
  Badge,
  Notifications,
  Security,
  Language,
  ColorLens,
  AccessTime,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useSnackbar } from 'notistack';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';

const profileSchema = Yup.object({
  firstname: Yup.string().required('Prénom requis'),
  lastname: Yup.string().required('Nom requis'),
  username: Yup.string().required('Nom d\'utilisateur requis'),
  email: Yup.string().email('Email invalide').required('Email requis'),
  phone: Yup.string(),
});

const passwordSchema = Yup.object({
  currentPassword: Yup.string().required('Mot de passe actuel requis'),
  newPassword: Yup.string()
    .min(8, 'Minimum 8 caractères')
    .required('Nouveau mot de passe requis'),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref('newPassword'), null], 'Les mots de passe doivent correspondre')
    .required('Confirmation requise'),
});

function Profile() {
  const { enqueueSnackbar } = useSnackbar();
  const [tabValue, setTabValue] = useState(0);
  const [editMode, setEditMode] = useState(false);
  const [preferences, setPreferences] = useState({
    emailNotifications: true,
    pushNotifications: false,
    darkMode: false,
    language: 'fr',
  });

  // Mock user data
  const [userData] = useState({
    id: 1,
    firstname: 'Jean',
    lastname: 'Dupont',
    username: 'jdupont',
    email: 'jean.dupont@example.com',
    phone: '01 23 45 67 89',
    role: 'CHEF_PROJET',
    department: 'Gestion de Projets',
    joinedDate: '2023-01-15',
    lastLogin: '2024-01-13 14:30',
  });

  const handleProfileSubmit = (values, { setSubmitting }) => {
    setTimeout(() => {
      enqueueSnackbar('Profil mis à jour avec succès', { variant: 'success' });
      setEditMode(false);
      setSubmitting(false);
    }, 1000);
  };

  const handlePasswordSubmit = (values, { setSubmitting, resetForm }) => {
    setTimeout(() => {
      enqueueSnackbar('Mot de passe modifié avec succès', { variant: 'success' });
      resetForm();
      setSubmitting(false);
    }, 1000);
  };

  const handlePreferenceChange = (preference, value) => {
    setPreferences(prev => ({ ...prev, [preference]: value }));
    enqueueSnackbar('Préférences mises à jour', { variant: 'info' });
  };

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <Typography variant="h4" fontWeight="bold" gutterBottom>
          Mon Profil
        </Typography>

        <Grid container spacing={3}>
          {/* Left Column - Profile Card */}
          <Grid item xs={12} md={4}>
            <Card>
              <CardContent sx={{ textAlign: 'center', py: 4 }}>
                <Avatar
                  sx={{
                    width: 120,
                    height: 120,
                    mx: 'auto',
                    mb: 2,
                    bgcolor: 'primary.main',
                    fontSize: '3rem',
                  }}
                >
                  {userData.firstname[0]}{userData.lastname[0]}
                </Avatar>
                
                <Typography variant="h5" fontWeight="bold">
                  {userData.firstname} {userData.lastname}
                </Typography>
                
                <Typography variant="body2" color="text.secondary" gutterBottom>
                  @{userData.username}
                </Typography>
                
                <Chip
                  label={userData.role}
                  color="primary"
                  size="small"
                  sx={{ mt: 1, mb: 2 }}
                />
                
                <List dense>
                  <ListItem>
                    <ListItemIcon>
                      <Business fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary={userData.department} />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon>
                      <Email fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary={userData.email} />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon>
                      <Phone fontSize="small" />
                    </ListItemIcon>
                    <ListItemText primary={userData.phone} />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon>
                      <AccessTime fontSize="small" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Dernière connexion"
                      secondary={userData.lastLogin}
                    />
                  </ListItem>
                </List>
              </CardContent>
            </Card>
          </Grid>

          {/* Right Column - Tabs */}
          <Grid item xs={12} md={8}>
            <Paper sx={{ p: 3 }}>
              <Tabs value={tabValue} onChange={(e, v) => setTabValue(v)}>
                <Tab label="Informations" icon={<Person />} iconPosition="start" />
                <Tab label="Sécurité" icon={<Lock />} iconPosition="start" />
                <Tab label="Préférences" icon={<Settings />} iconPosition="start" />
              </Tabs>

              {/* Information Tab */}
              {tabValue === 0 && (
                <Box sx={{ mt: 3 }}>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                    <Typography variant="h6">Informations personnelles</Typography>
                    {!editMode && (
                      <Button
                        startIcon={<Edit />}
                        onClick={() => setEditMode(true)}
                      >
                        Modifier
                      </Button>
                    )}
                  </Box>

                  <Formik
                    initialValues={{
                      firstname: userData.firstname,
                      lastname: userData.lastname,
                      username: userData.username,
                      email: userData.email,
                      phone: userData.phone,
                    }}
                    validationSchema={profileSchema}
                    onSubmit={handleProfileSubmit}
                  >
                    {({ values, errors, touched, handleChange, handleBlur, isSubmitting }) => (
                      <Form>
                        <Grid container spacing={2}>
                          <Grid item xs={12} sm={6}>
                            <TextField
                              fullWidth
                              name="firstname"
                              label="Prénom"
                              value={values.firstname}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              error={touched.firstname && Boolean(errors.firstname)}
                              helperText={touched.firstname && errors.firstname}
                              disabled={!editMode}
                            />
                          </Grid>
                          <Grid item xs={12} sm={6}>
                            <TextField
                              fullWidth
                              name="lastname"
                              label="Nom"
                              value={values.lastname}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              error={touched.lastname && Boolean(errors.lastname)}
                              helperText={touched.lastname && errors.lastname}
                              disabled={!editMode}
                            />
                          </Grid>
                          <Grid item xs={12} sm={6}>
                            <TextField
                              fullWidth
                              name="username"
                              label="Nom d'utilisateur"
                              value={values.username}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              error={touched.username && Boolean(errors.username)}
                              helperText={touched.username && errors.username}
                              disabled={!editMode}
                            />
                          </Grid>
                          <Grid item xs={12} sm={6}>
                            <TextField
                              fullWidth
                              name="phone"
                              label="Téléphone"
                              value={values.phone}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              disabled={!editMode}
                            />
                          </Grid>
                          <Grid item xs={12}>
                            <TextField
                              fullWidth
                              name="email"
                              label="Email"
                              type="email"
                              value={values.email}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              error={touched.email && Boolean(errors.email)}
                              helperText={touched.email && errors.email}
                              disabled={!editMode}
                            />
                          </Grid>
                        </Grid>

                        {editMode && (
                          <Box display="flex" justifyContent="flex-end" gap={2} mt={3}>
                            <Button onClick={() => setEditMode(false)}>
                              Annuler
                            </Button>
                            <Button
                              type="submit"
                              variant="contained"
                              startIcon={<Save />}
                              disabled={isSubmitting}
                            >
                              Enregistrer
                            </Button>
                          </Box>
                        )}
                      </Form>
                    )}
                  </Formik>
                </Box>
              )}

              {/* Security Tab */}
              {tabValue === 1 && (
                <Box sx={{ mt: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    Changer le mot de passe
                  </Typography>
                  
                  <Formik
                    initialValues={{
                      currentPassword: '',
                      newPassword: '',
                      confirmPassword: '',
                    }}
                    validationSchema={passwordSchema}
                    onSubmit={handlePasswordSubmit}
                  >
                    {({ values, errors, touched, handleChange, handleBlur, isSubmitting }) => (
                      <Form>
                        <Grid container spacing={2}>
                          <Grid item xs={12}>
                            <TextField
                              fullWidth
                              type="password"
                              name="currentPassword"
                              label="Mot de passe actuel"
                              value={values.currentPassword}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              error={touched.currentPassword && Boolean(errors.currentPassword)}
                              helperText={touched.currentPassword && errors.currentPassword}
                            />
                          </Grid>
                          <Grid item xs={12}>
                            <TextField
                              fullWidth
                              type="password"
                              name="newPassword"
                              label="Nouveau mot de passe"
                              value={values.newPassword}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              error={touched.newPassword && Boolean(errors.newPassword)}
                              helperText={touched.newPassword && errors.newPassword}
                            />
                          </Grid>
                          <Grid item xs={12}>
                            <TextField
                              fullWidth
                              type="password"
                              name="confirmPassword"
                              label="Confirmer le nouveau mot de passe"
                              value={values.confirmPassword}
                              onChange={handleChange}
                              onBlur={handleBlur}
                              error={touched.confirmPassword && Boolean(errors.confirmPassword)}
                              helperText={touched.confirmPassword && errors.confirmPassword}
                            />
                          </Grid>
                        </Grid>
                        
                        <Button
                          type="submit"
                          variant="contained"
                          sx={{ mt: 3 }}
                          disabled={isSubmitting}
                        >
                          Modifier le mot de passe
                        </Button>
                      </Form>
                    )}
                  </Formik>
                </Box>
              )}

              {/* Preferences Tab */}
              {tabValue === 2 && (
                <Box sx={{ mt: 3 }}>
                  <Typography variant="h6" gutterBottom>
                    Préférences
                  </Typography>
                  
                  <List>
                    <ListItem>
                      <ListItemIcon>
                        <Email />
                      </ListItemIcon>
                      <ListItemText
                        primary="Notifications par email"
                        secondary="Recevoir des notifications importantes par email"
                      />
                      <Switch
                        checked={preferences.emailNotifications}
                        onChange={(e) => handlePreferenceChange('emailNotifications', e.target.checked)}
                      />
                    </ListItem>
                    
                    <Divider />
                    
                    <ListItem>
                      <ListItemIcon>
                        <ColorLens />
                      </ListItemIcon>
                      <ListItemText
                        primary="Mode sombre"
                        secondary="Activer le thème sombre"
                      />
                      <Switch
                        checked={preferences.darkMode}
                        onChange={(e) => handlePreferenceChange('darkMode', e.target.checked)}
                      />
                    </ListItem>
                    
                    <Divider />
                    
                    <ListItem>
                      <ListItemIcon>
                        <Language />
                      </ListItemIcon>
                      <ListItemText
                        primary="Langue"
                        secondary="Choisir la langue de l'interface"
                      />
                      <TextField
                        select
                        size="small"
                        value={preferences.language}
                        onChange={(e) => handlePreferenceChange('language', e.target.value)}
                        SelectProps={{ native: true }}
                      >
                        <option value="fr">Français</option>
                        <option value="en">English</option>
                      </TextField>
                    </ListItem>
                  </List>
                </Box>
              )}
            </Paper>
          </Grid>
        </Grid>
      </motion.div>
    </Container>
  );
}

// Missing import
const Settings = Security;

export default Profile;