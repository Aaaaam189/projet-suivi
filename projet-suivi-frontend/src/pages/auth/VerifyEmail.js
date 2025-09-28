import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Container,
  Paper,
  TextField,
  Button,
  Typography,
  Box,
  Alert,
  CircularProgress,
} from '@mui/material';
import { MarkEmailRead, Refresh } from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useSnackbar } from 'notistack';
import { verifyEmail, resendVerificationCode } from '../../services/authService';

function VerifyEmail() {
  const navigate = useNavigate();
  const location = useLocation();
  const { enqueueSnackbar } = useSnackbar();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  
  const email = location.state?.email || '';

  const handleVerify = async () => {
    if (!code || code.length !== 6) {
      setError('Veuillez entrer un code à 6 chiffres');
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      await verifyEmail(email, code);
      enqueueSnackbar('Email vérifié avec succès!', { variant: 'success' });
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.message || 'Code de vérification invalide');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      await resendVerificationCode(email);
      enqueueSnackbar('Code de vérification renvoyé!', { variant: 'info' });
    } catch (err) {
      enqueueSnackbar('Erreur lors de l\'envoi du code', { variant: 'error' });
    } finally {
      setResending(false);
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
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Paper
            elevation={3}
            sx={{
              p: 4,
              textAlign: 'center',
              borderRadius: 3,
            }}
          >
            <MarkEmailRead sx={{ fontSize: 64, color: 'primary.main', mb: 2 }} />
            
            <Typography variant="h4" fontWeight="bold" gutterBottom>
              Vérifiez votre email
            </Typography>
            
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
              Nous avons envoyé un code de vérification à
              <br />
              <strong>{email}</strong>
            </Typography>

            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            <TextField
              fullWidth
              label="Code de vérification"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="123456"
              inputProps={{ maxLength: 6 }}
              sx={{ mb: 3 }}
            />

            <Button
              fullWidth
              variant="contained"
              size="large"
              onClick={handleVerify}
              disabled={loading || !code}
              sx={{ mb: 2 }}
            >
              {loading ? <CircularProgress size={24} /> : 'Vérifier'}
            </Button>

            <Button
              fullWidth
              variant="outlined"
              startIcon={<Refresh />}
              onClick={handleResend}
              disabled={resending}
            >
              {resending ? 'Envoi...' : 'Renvoyer le code'}
            </Button>
          </Paper>
        </motion.div>
      </Box>
    </Container>
  );
}

export default VerifyEmail;