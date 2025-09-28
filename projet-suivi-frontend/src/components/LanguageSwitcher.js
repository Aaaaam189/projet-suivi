import React from 'react';
import {
  IconButton,
  Menu,
  MenuItem,
  Box,
  Typography,
  Button,
  Chip,
  Tooltip
} from '@mui/material';
import { Language, Translate } from '@mui/icons-material';
import { useLanguage } from '../contexts/LanguageContext';

const LanguageSwitcher = ({ 
  variant = 'button',
  position = 'topRight', // New prop for positioning
  size = 'medium' 
}) => {
  const { language, setLanguage, t } = useLanguage();
  const [anchorEl, setAnchorEl] = React.useState(null);

  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLanguageChange = (lang) => {
    setLanguage(lang);
    handleClose();
  };

  const getLanguageFlag = (lang) => {
    return lang === 'fr' ? '🇫🇷' : '🇬🇧';
  };

  const getLanguageLabel = (lang) => {
    return lang === 'fr' ? 'Français' : 'English';
  };

  // Styling based on position
  const getPositionStyles = () => {
    switch (position) {
      case 'topRight':
        return {
          position: 'fixed',
          top: 16,
          right: 16,
          zIndex: 1300, // Above most Material-UI components
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          backdropFilter: 'blur(8px)',
          borderRadius: '8px',
          padding: '4px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        };
      case 'navbar':
        return {};
      default:
        return {};
    }
  };

  // Floating top-right variant
  if (position === 'topRight') {
    return (
      <Box sx={getPositionStyles()}>
        <Tooltip title={t('settings.language')} arrow>
          <IconButton
            onClick={handleClick}
            size={size}
            sx={{
              '&:hover': {
                backgroundColor: 'rgba(0,0,0,0.04)',
              }
            }}
          >
            <Translate fontSize={size} />
            <Typography 
              variant="caption" 
              sx={{ 
                ml: 0.5, 
                fontWeight: 'bold',
                display: { xs: 'none', sm: 'block' } 
              }}
            >
              {language.toUpperCase()}
            </Typography>
          </IconButton>
        </Tooltip>
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleClose}
          transformOrigin={{ horizontal: 'right', vertical: 'top' }}
          anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          PaperProps={{
            sx: {
              mt: 1,
              boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
              borderRadius: '8px',
              minWidth: '140px'
            }
          }}
        >
          <MenuItem
            onClick={() => handleLanguageChange('fr')}
            selected={language === 'fr'}
            sx={{
              py: 1.5,
              '&.Mui-selected': {
                backgroundColor: 'primary.light',
                color: 'primary.contrastText',
              }
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <span style={{ fontSize: '18px' }}>🇫🇷</span>
              <Typography variant="body2">Français</Typography>
            </Box>
          </MenuItem>
          <MenuItem
            onClick={() => handleLanguageChange('en')}
            selected={language === 'en'}
            sx={{
              py: 1.5,
              '&.Mui-selected': {
                backgroundColor: 'primary.light',
                color: 'primary.contrastText',
              }
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <span style={{ fontSize: '18px' }}>🇬🇧</span>
              <Typography variant="body2">English</Typography>
            </Box>
          </MenuItem>
        </Menu>
      </Box>
    );
  }

  // Simple chip variant for login page
  if (variant === 'chip') {
    return (
      <>
        <Chip
          icon={<Language />}
          label={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
              {getLanguageFlag(language)}
              <span>{language.toUpperCase()}</span>
            </Box>
          }
          onClick={handleClick}
          variant="outlined"
          size={size}
          sx={{
            borderColor: 'primary.main',
            '&:hover': {
              bgcolor: 'primary.main',
              color: 'white',
              borderColor: 'primary.main',
              '& .MuiChip-icon': {
                color: 'white'
              }
            }
          }}
        />
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleClose}
          PaperProps={{
            sx: {
              boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
              borderRadius: '8px'
            }
          }}
        >
          <MenuItem
            onClick={() => handleLanguageChange('fr')}
            selected={language === 'fr'}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <span>🇫🇷</span>
              <Typography>Français</Typography>
            </Box>
          </MenuItem>
          <MenuItem
            onClick={() => handleLanguageChange('en')}
            selected={language === 'en'}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <span>🇬🇧</span>
              <Typography>English</Typography>
            </Box>
          </MenuItem>
        </Menu>
      </>
    );
  }

  // Button variant for navbar
  return (
    <>
      <Button
        onClick={handleClick}
        startIcon={<Language />}
        variant="outlined"
        size={size}
        sx={{
          minWidth: 'auto',
          '& .MuiButton-startIcon': {
            margin: 0
          }
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, ml: 0.5 }}>
          {getLanguageFlag(language)}
          <span>{language.toUpperCase()}</span>
        </Box>
      </Button>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleClose}
        PaperProps={{
          sx: {
            boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
            borderRadius: '8px'
          }
        }}
      >
        <MenuItem
          onClick={() => handleLanguageChange('fr')}
          selected={language === 'fr'}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <span>🇫🇷</span>
            <Typography>Français</Typography>
          </Box>
        </MenuItem>
        <MenuItem
          onClick={() => handleLanguageChange('en')}
          selected={language === 'en'}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <span>🇬🇧</span>
            <Typography>English</Typography>
          </Box>
        </MenuItem>
      </Menu>
    </>
  );
};

export default LanguageSwitcher;