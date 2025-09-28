import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  IconButton,
  InputAdornment,
  Alert,
  Divider,
  CircularProgress,
} from '@mui/material';
import {
  Visibility,
  VisibilityOff,
  Email,
  Lock,
  Business,
  Language,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useSnackbar } from 'notistack';
import { login } from '../../services/authService';
import { setCredentials } from '../../store/authSlice';
import { useLanguage } from '../../contexts/LanguageContext';
import LanguageSwitcher from '../../components/LanguageSwitcher';

function Login() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { enqueueSnackbar } = useSnackbar();
  const { t, language } = useLanguage();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  // Dynamic validation schema based on language
  const validationSchema = Yup.object({
    email: Yup.string()
      .email(language === 'fr' ? 'Email invalide' : 'Invalid email')
      .required(language === 'fr' ? 'Email requis' : 'Email required'),
    password: Yup.string()
      .min(6, language === 'fr' 
        ? 'Le mot de passe doit contenir au moins 6 caractères' 
        : 'Password must be at least 6 characters')
      .required(language === 'fr' ? 'Mot de passe requis' : 'Password required'),
  });

  const handleSubmit = async (values, { setSubmitting }) => {
    setError('');
    try {
      const response = await login(values.email, values.password);
      
      // Store token and user info
      dispatch(setCredentials({
        user: response.user,
        token: response.token,
        role: response.role,
      }));
      
      enqueueSnackbar(
        language === 'fr' ? 'Connexion réussie!' : 'Login successful!', 
        { variant: 'success' }
      );
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 
        (language === 'fr' 
          ? 'Erreur de connexion. Vérifiez vos identifiants.'
          : 'Login error. Please check your credentials.'));
      enqueueSnackbar(
        language === 'fr' ? 'Échec de la connexion' : 'Login failed', 
        { variant: 'error' }
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container component="main" maxWidth="sm">
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          py: 4,
          position: 'relative',
        }}
      >
        {/* Language Switcher - Top Right Corner */}
        <Box sx={{ 
          position: 'absolute', 
          top: 20, 
          right: 20,
          zIndex: 1000 
        }}>
          <LanguageSwitcher variant="chip" />
        </Box>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Paper
            elevation={3}
            sx={{
              p: 4,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              borderRadius: 3,
              background: 'linear-gradient(145deg, #ffffff 0%, #f5f5f5 100%)',
            }}
          >
            {/* Logo & Title */}
            <Box sx={{ mb: 3, textAlign: 'center' }}>
              <Business sx={{ fontSize: 48, color: 'primary.main', mb: 2 }} />
              <Typography component="h1" variant="h4" fontWeight="bold" color="primary">
                {t('auth.projectManagement')}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                {language === 'fr' 
                  ? 'Connectez-vous à votre espace'
                  : 'Sign in to your workspace'}
              </Typography>
            </Box>

            {/* Error Alert */}
            {error && (
              <Alert severity="error" sx={{ width: '100%', mb: 2 }}>
                {error}
              </Alert>
            )}

            {/* Login Form */}
            <Formik
              initialValues={{
                email: '',
                password: '',
              }}
              validationSchema={validationSchema}
              onSubmit={handleSubmit}
            >
              {({ values, errors, touched, handleChange, handleBlur, isSubmitting }) => (
                <Form style={{ width: '100%' }}>
                  <TextField
                    fullWidth
                    id="email"
                    name="email"
                    label={t('auth.email')}
                    type="email"
                    value={values.email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    error={touched.email && Boolean(errors.email)}
                    helperText={touched.email && errors.email}
                    margin="normal"
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Email color="action" />
                        </InputAdornment>
                      ),
                    }}
                    sx={{ mb: 2 }}
                  />

                  <TextField
                    fullWidth
                    id="password"
                    name="password"
                    label={t('auth.password')}
                    type={showPassword ? 'text' : 'password'}
                    value={values.password}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    error={touched.password && Boolean(errors.password)}
                    helperText={touched.password && errors.password}
                    margin="normal"
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Lock color="action" />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={() => setShowPassword(!showPassword)}
                            edge="end"
                          >
                            {showPassword ? <VisibilityOff /> : <Visibility />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                    sx={{ mb: 1 }}
                  />

                  {/* Forgot Password Link */}
                  <Box sx={{ textAlign: 'right', mb: 3 }}>
                    <Link
                      to="/forgot-password"
                      style={{
                        color: '#1976d2',
                        textDecoration: 'none',
                        fontSize: '14px',
                      }}
                    >
                      {t('auth.forgotPassword')}
                    </Link>
                  </Box>

                  {/* Submit Button */}
                  <Button
                    type="submit"
                    fullWidth
                    variant="contained"
                    size="large"
                    disabled={isSubmitting}
                    sx={{
                      py: 1.5,
                      mb: 2,
                      background: 'linear-gradient(45deg, #1976d2 30%, #42a5f5 90%)',
                      boxShadow: '0 3px 5px 2px rgba(33, 150, 243, .3)',
                      '&:hover': {
                        background: 'linear-gradient(45deg, #1565c0 30%, #1976d2 90%)',
                      },
                    }}
                  >
                    {isSubmitting ? (
                      <CircularProgress size={24} color="inherit" />
                    ) : (
                      t('auth.signInButton')
                    )}
                  </Button>

                  <Divider sx={{ my: 3 }}>{t('auth.or')}</Divider>

                  {/* Sign Up Link */}
                  <Box sx={{ textAlign: 'center' }}>
                    <Typography variant="body2" color="text.secondary">
                      {t('auth.noAccount')}{' '}
                      <Link
                        to="/signup"
                        style={{
                          color: '#1976d2',
                          textDecoration: 'none',
                          fontWeight: 'bold',
                        }}
                      >
                        {t('auth.signUp')}
                      </Link>
                    </Typography>
                  </Box>
                </Form>
              )}
            </Formik>
          </Paper>
        </motion.div>
      </Box>
    </Container>
  );
}

export default Login;