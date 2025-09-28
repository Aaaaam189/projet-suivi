import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  IconButton,
  Chip,
  Button,
  Divider,
  Badge,
  Alert,
  CircularProgress,
  Tabs,
  Tab,
  Menu,
  MenuItem,
} from '@mui/material';
import {
  Notifications as NotificationsIcon,
  MarkEmailRead,
  Delete,
  Info,
  Warning,
  CheckCircle,
  Error,
  Assignment,
  MoreVert,
  Refresh,
  DoneAll,
} from '@mui/icons-material';
import { motion, AnimatePresence } from 'framer-motion';
import { useSnackbar } from 'notistack';
import dataService from "../services/dataService";
import { format, formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

function Notifications() {
  const { enqueueSnackbar } = useSnackbar();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTab, setSelectedTab] = useState(0); // 0: Toutes, 1: Non lues, 2: Lues
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedNotification, setSelectedNotification] = useState(null);

  useEffect(() => {
  loadNotifications();
}, []);

const loadNotifications = async () => {
  setLoading(true);
  try {
    const data = await dataService.getUserNotifications();
    const notificationsArray = Array.isArray(data) ? data : [];
    setNotifications(notificationsArray);
  } catch (error) {
    enqueueSnackbar('Erreur lors du chargement des notifications', { variant: 'error' });
    console.error('Error loading notifications:', error);
    setNotifications([]);
  } finally {
    setLoading(false);
  }
};

  const handleMarkAsRead = async (notification) => {
    if (notification.lu) return;
    
    try {
      const success = await dataService.markNotificationAsRead(notification.id);
      if (success) {
        setNotifications(prev => prev.map(n => 
          n.id === notification.id 
            ? { ...n, lu: true, dateLecture: new Date().toISOString() }
            : n
        ));
        enqueueSnackbar('Notification marquée comme lue', { variant: 'success' });
      }
    } catch (error) {
      enqueueSnackbar('Erreur lors de la mise à jour', { variant: 'error' });
      console.error('Error marking notification as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      const success = await dataService.markAllNotificationsAsRead();
      if (success) {
        const now = new Date().toISOString();
        setNotifications(prev => prev.map(n => ({
          ...n,
          lu: true,
          dateLecture: now
        })));
        enqueueSnackbar('Toutes les notifications ont été marquées comme lues', { variant: 'success' });
      }
    } catch (error) {
      enqueueSnackbar('Erreur lors de la mise à jour', { variant: 'error' });
      console.error('Error marking all as read:', error);
    }
  };

  const handleDelete = async (id) => {
    try {
      // Assuming you have a delete endpoint - if not, you'll need to add it to your backend
      // await dataService.deleteNotification(id);
      setNotifications(prev => prev.filter(n => n.id !== id));
      enqueueSnackbar('Notification supprimée', { variant: 'success' });
      handleCloseMenu();
    } catch (error) {
      enqueueSnackbar('Erreur lors de la suppression', { variant: 'error' });
      console.error('Error deleting notification:', error);
    }
  };

  const handleOpenMenu = (event, notification) => {
    setAnchorEl(event.currentTarget);
    setSelectedNotification(notification);
  };

  const handleCloseMenu = () => {
    setAnchorEl(null);
    setSelectedNotification(null);
  };

  const getNotificationIcon = (type) => {
    const iconProps = { sx: { width: 40, height: 40 } };
    switch (type) {
      case 'INFO':
        return <Info {...iconProps} sx={{ ...iconProps.sx, color: 'info.main' }} />;
      case 'WARNING':
      case 'AVERTISSEMENT':
        return <Warning {...iconProps} sx={{ ...iconProps.sx, color: 'warning.main' }} />;
      case 'SUCCESS':
      case 'SUCCES':
        return <CheckCircle {...iconProps} sx={{ ...iconProps.sx, color: 'success.main' }} />;
      case 'ERROR':
      case 'ERREUR':
        return <Error {...iconProps} sx={{ ...iconProps.sx, color: 'error.main' }} />;
      case 'PROJET':
      case 'PROJECT':
        return <Assignment {...iconProps} sx={{ ...iconProps.sx, color: 'primary.main' }} />;
      default:
        return <NotificationsIcon {...iconProps} sx={{ ...iconProps.sx, color: 'text.secondary' }} />;
    }
  };

  const getNotificationColor = (type) => {
    switch (type) {
      case 'INFO':
        return 'info';
      case 'WARNING':
      case 'AVERTISSEMENT':
        return 'warning';
      case 'SUCCESS':
      case 'SUCCES':
        return 'success';
      case 'ERROR':
      case 'ERREUR':
        return 'error';
      case 'PROJET':
      case 'PROJECT':
        return 'primary';
      default:
        return 'default';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffInHours = (now - date) / (1000 * 60 * 60);
      
      if (diffInHours < 24) {
        return formatDistanceToNow(date, { addSuffix: true, locale: fr });
      } else {
        return format(date, 'dd MMM yyyy à HH:mm', { locale: fr });
      }
    } catch (error) {
      return dateString;
    }
  };

  const filteredNotifications = notifications.filter(n => {
    if (selectedTab === 1) return !n.lu; // Non lues
    if (selectedTab === 2) return n.lu; // Lues
    return true; // Toutes
  });

  const unreadCount = notifications.filter(n => !n.lu).length;

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Box display="flex" alignItems="center">
            <Badge badgeContent={unreadCount} color="error" sx={{ mr: 2 }}>
              <NotificationsIcon sx={{ fontSize: 32 }} />
            </Badge>
            <Typography variant="h4" fontWeight="bold">
              Notifications
            </Typography>
          </Box>
          <Box>
            <IconButton onClick={loadNotifications} sx={{ mr: 1 }}>
              <Refresh />
            </IconButton>
            {unreadCount > 0 && (
              <Button
                variant="outlined"
                startIcon={<DoneAll />}
                onClick={handleMarkAllAsRead}
              >
                Tout marquer comme lu
              </Button>
            )}
          </Box>
        </Box>

        {/* Stats */}
        <Box display="flex" gap={2} mb={3}>
          <Paper sx={{ p: 2, flex: 1 }}>
            <Typography variant="h6" color="primary">
              {notifications.length}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Total des notifications
            </Typography>
          </Paper>
          <Paper sx={{ p: 2, flex: 1 }}>
            <Typography variant="h6" color="error">
              {unreadCount}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Non lues
            </Typography>
          </Paper>
          <Paper sx={{ p: 2, flex: 1 }}>
            <Typography variant="h6" color="success.main">
              {notifications.filter(n => n.lu).length}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Lues
            </Typography>
          </Paper>
        </Box>

        {/* Tabs */}
        <Paper sx={{ mb: 3 }}>
          <Tabs
            value={selectedTab}
            onChange={(e, newValue) => setSelectedTab(newValue)}
            indicatorColor="primary"
            textColor="primary"
            variant="fullWidth"
          >
            <Tab label={`Toutes (${notifications.length})`} />
            <Tab label={`Non lues (${unreadCount})`} />
            <Tab label={`Lues (${notifications.filter(n => n.lu).length})`} />
          </Tabs>
        </Paper>

        {/* Notifications List */}
        <Paper>
          {filteredNotifications.length === 0 ? (
            <Box p={4} textAlign="center">
              <NotificationsIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
              <Typography variant="h6" color="text.secondary">
                {selectedTab === 1 
                  ? 'Aucune notification non lue'
                  : selectedTab === 2
                  ? 'Aucune notification lue'
                  : 'Aucune notification'}
              </Typography>
            </Box>
          ) : (
            <List>
              <AnimatePresence>
                {filteredNotifications.map((notification, index) => (
                  <motion.div
                    key={notification.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                  >
                    <ListItem
                      sx={{
                        bgcolor: notification.lu ? 'transparent' : 'action.hover',
                        '&:hover': { bgcolor: 'action.selected' },
                        cursor: 'pointer',
                      }}
                      onClick={() => handleMarkAsRead(notification)}
                      secondaryAction={
                        <Box>
                          {!notification.lu && (
                            <Chip 
                              label="Nouveau" 
                              size="small" 
                              color="error" 
                              sx={{ mr: 1 }}
                            />
                          )}
                          <IconButton
                            edge="end"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenMenu(e, notification);
                            }}
                          >
                            <MoreVert />
                          </IconButton>
                        </Box>
                      }
                    >
                      <ListItemAvatar>
                        <Avatar>
                          {getNotificationIcon(notification.type)}
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={
                          <Box display="flex" alignItems="center" gap={1}>
                            <Typography 
                              variant="body1" 
                              fontWeight={notification.lu ? 'normal' : 'bold'}
                            >
                              {notification.titre}
                            </Typography>
                            <Chip 
                              label={notification.type} 
                              size="small" 
                              color={getNotificationColor(notification.type)}
                              variant="outlined"
                            />
                          </Box>
                        }
                        secondary={
                          <Box>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                              {notification.message}
                            </Typography>
                            <Box display="flex" alignItems="center" gap={2}>
                              <Typography variant="caption" color="text.disabled">
                                {formatDate(notification.dateCreation)}
                              </Typography>
                              {notification.lu && notification.dateLecture && (
                                <Typography variant="caption" color="text.disabled">
                                  • Lu {formatDate(notification.dateLecture)}
                                </Typography>
                              )}
                              {notification.projet && (
                                <Chip 
                                  label={`Projet: ${notification.projet.nom || notification.projet}`}
                                  size="small"
                                  variant="outlined"
                                />
                              )}
                            </Box>
                          </Box>
                        }
                      />
                    </ListItem>
                    {index < filteredNotifications.length - 1 && <Divider />}
                  </motion.div>
                ))}
              </AnimatePresence>
            </List>
          )}
        </Paper>

        {/* Context Menu */}
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleCloseMenu}
        >
          {selectedNotification && !selectedNotification.lu && (
            <MenuItem onClick={() => {
              handleMarkAsRead(selectedNotification);
              handleCloseMenu();
            }}>
              <MarkEmailRead sx={{ mr: 1 }} /> Marquer comme lu
            </MenuItem>
          )}
          <MenuItem onClick={() => handleDelete(selectedNotification?.id)}>
            <Delete sx={{ mr: 1 }} /> Supprimer
          </MenuItem>
        </Menu>
      </motion.div>
    </Container>
  );
}

export default Notifications;