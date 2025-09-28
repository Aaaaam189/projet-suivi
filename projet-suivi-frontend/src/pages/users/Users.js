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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Chip,
  Avatar,
  Card,
  CardContent,
  CardActions,
  CircularProgress,
  Alert,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import { DataGrid } from '@mui/x-data-grid';
import {
  Search,
  Edit,
  Delete,
  Email,
  Person,
  Refresh,
  AdminPanelSettings,
  Engineering,
  ShoppingCart,
  LocalShipping,
  Work,
  Shield,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useSnackbar } from 'notistack';
import { useSelector } from 'react-redux';
import userService from '../../services/userService';

function Users() {
  const { enqueueSnackbar } = useSnackbar();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [openDialog, setOpenDialog] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedRole, setSelectedRole] = useState('');
  const [filterRole, setFilterRole] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  
  const currentUser = useSelector(state => state.auth.user);

  // Roles that can be assigned (no admin)
  const roles = [
    { value: 'ROLE_CHEF_PROJET', label: 'Chef de Projet', color: '#9c27b0', icon: <Engineering /> },
    { value: 'ROLE_ACHETEUR', label: 'Acheteur', color: '#2196f3', icon: <ShoppingCart /> },
    { value: 'ROLE_RESPONSABLE_PRODUCTION', label: 'Responsable Production', color: '#4caf50', icon: <Work /> },
    { value: 'ROLE_LOGISTIQUE', label: 'Logistique', color: '#ff9800', icon: <LocalShipping /> },
    { value: 'ROLE_EMPLOYEE', label: 'Employé', color: '#607d8b', icon: <Person /> },
  ];
  
  // All roles for display purposes
  const allRoles = [
    { value: 'ROLE_ADMIN', label: 'Administrateur', color: '#f44336', icon: <AdminPanelSettings /> },
    ...roles
  ];

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await userService.getAllUsers();
      // Filter out current user AND all admin users
      const filteredData = data.filter(user => 
        user.id !== currentUser?.id && 
        user.role !== 'ROLE_ADMIN'
      );
      setUsers(filteredData);
    } catch (error) {
      enqueueSnackbar('Erreur lors du chargement des utilisateurs', { variant: 'error' });
      console.error('Error loading users:', error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const loadUsersByRole = async (role) => {
    setLoading(true);
    try {
      let data;
      if (role) {
        // Call getUsersByRole with an array of roles
        data = await userService.getUsersByRole([role]);
      } else {
        // Get all users if no role specified
        data = await userService.getAllUsers();
      }

      // Filter out current user AND all admin users
      const filteredData = data.filter(user => 
        user.id !== currentUser?.id && 
        user.role !== 'ROLE_ADMIN'
      );
      setUsers(filteredData);
    } catch (error) {
      enqueueSnackbar('Erreur lors du chargement des utilisateurs', { variant: 'error' });
      console.error('Error loading users:', error);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleFilterChange = (event) => {
    const role = event.target.value;
    setFilterRole(role);
    loadUsersByRole(role);
  };

  const handleRoleChange = async () => {
    try {
      await userService.changeUserRole(selectedUser.id, selectedRole);
      // Reload users to get updated data
      if (filterRole) {
        loadUsersByRole(filterRole);
      } else {
        loadUsers();
      }
      enqueueSnackbar('Rôle modifié avec succès', { variant: 'success' });
      handleCloseDialog();
    } catch (error) {
      enqueueSnackbar('Erreur lors de la modification du rôle', { variant: 'error' });
      console.error('Error changing role:', error);
    }
  };

  const handleDelete = async (userId) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur?')) {
      try {
        await userService.deleteUser(userId);
        setUsers(prev => prev.filter(u => u.id !== userId));
        enqueueSnackbar('Utilisateur supprimé', { variant: 'success' });
      } catch (error) {
        enqueueSnackbar('Erreur lors de la suppression', { variant: 'error' });
        console.error('Error deleting user:', error);
      }
    }
  };

  const handleOpenDialog = (user) => {
    setSelectedUser(user);
    setSelectedRole(user.role);
    setOpenDialog(true);
  };

  const handleCloseDialog = () => {
    setOpenDialog(false);
    setSelectedUser(null);
    setSelectedRole('');
  };

  const getRoleInfo = (roleValue) => allRoles.find(r => r.value === roleValue) || allRoles[5];

  // Filter by search term only (role filtering is done on backend)
  const filteredUsers = users.filter(user =>
    user.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.firstname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.lastname?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const columns = [
    { field: 'username', headerName: 'Nom d\'utilisateur', width: 150 },
    { 
      field: 'fullName', 
      headerName: 'Nom complet', 
      flex: 1, 
      valueGetter: (params) => {
        if (!params || !params.row) return '';
        return `${params.row.firstname || ''} ${params.row.lastname || ''}`.trim();
      }
    },
    { field: 'email', headerName: 'Email', width: 250 },
    { 
      field: 'role', 
      headerName: 'Rôle', 
      width: 200, 
      renderCell: (params) => {
        if (!params || !params.value) return null;
        const roleInfo = getRoleInfo(params.value);
        return <Chip icon={roleInfo.icon} label={roleInfo.label} size="small" sx={{ backgroundColor: roleInfo.color, color: 'white' }} />;
      }
    },
    { 
      field: 'actions', 
      headerName: 'Actions', 
      width: 120, 
      sortable: false, 
      renderCell: (params) => {
        if (!params || !params.row) return null;
        return (
          <Box>
            <IconButton size="small" onClick={() => handleOpenDialog(params.row)}><Edit fontSize="small" /></IconButton>
            <IconButton size="small" onClick={() => handleDelete(params.row.id)}>
              <Delete fontSize="small" />
            </IconButton>
          </Box>
        );
      }
    },
  ];

  const handleRefresh = () => {
    if (filterRole) {
      loadUsersByRole(filterRole);
    } else {
      loadUsers();
    }
  };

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
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        {/* Header */}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Box>
            <Typography variant="h4" fontWeight="bold">Utilisateurs</Typography>
            <Typography variant="body2" color="text.secondary" mt={1}>Gérer les rôles et permissions des utilisateurs</Typography>
          </Box>
          <Box>
            <IconButton onClick={handleRefresh} sx={{ mr: 1 }}><Refresh /></IconButton>
          </Box>
        </Box>

        {/* Admin Badge */}
        <Alert severity="info" sx={{ mb: 3 }}>
          <strong>Zone d'administration</strong> - Seuls les administrateurs peuvent accéder à cette page
        </Alert>

        {/* Search & Filter */}
        <Box display="flex" alignItems="center" mb={2} gap={2}>
          <TextField
            fullWidth
            variant="outlined"
            placeholder="Rechercher un utilisateur..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            InputProps={{ startAdornment: <InputAdornment position="start"><Search /></InputAdornment> }}
          />
          <FormControl sx={{ minWidth: 200 }}>
            <InputLabel>Filtrer par rôle</InputLabel>
            <Select value={filterRole} label="Filtrer par rôle" onChange={handleRoleFilterChange}>
              <MenuItem value="">Tous</MenuItem>
              {roles.map(role => <MenuItem key={role.value} value={role.value}>{role.label}</MenuItem>)}
            </Select>
          </FormControl>
        </Box>

        {/* View Toggle */}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="body2" color="text.secondary">
            {filteredUsers.length} utilisateur(s) trouvé(s)
          </Typography>
          <Box>
            <Button variant={viewMode === 'grid' ? 'contained' : 'outlined'} onClick={() => setViewMode('grid')} sx={{ mr: 1 }}>Cartes</Button>
            <Button variant={viewMode === 'table' ? 'contained' : 'outlined'} onClick={() => setViewMode('table')}>Tableau</Button>
          </Box>
        </Box>

        {/* No Data Alert */}
        {filteredUsers.length === 0 && (
          <Alert severity="info" sx={{ mb: 3 }}>
            {searchTerm || filterRole ? 'Aucun utilisateur trouvé avec ces critères.' : 'Aucun utilisateur dans le système.'}
          </Alert>
        )}

        {/* Content */}
        {viewMode === 'grid' ? (
          <Grid container spacing={3}>
            {filteredUsers.map(user => {
              const roleInfo = getRoleInfo(user.role);
              return (
                <Grid item xs={12} sm={6} md={4} key={user.id}>
                  <motion.div whileHover={{ scale: 1.02 }} transition={{ type: 'spring', stiffness: 300 }}>
                    <Card>
                      <CardContent>
                        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                          <Avatar sx={{ bgcolor: roleInfo.color, width: 56, height: 56 }}>{roleInfo.icon}</Avatar>
                        </Box>
                        <Typography variant="h6" fontWeight="bold" gutterBottom>{user.firstname} {user.lastname}</Typography>
                        <Typography variant="body2" color="text.secondary" gutterBottom>@{user.username}</Typography>
                        <Chip icon={roleInfo.icon} label={roleInfo.label} size="small" sx={{ backgroundColor: roleInfo.color, color: 'white', mb: 2 }} />
                        <Box sx={{ mt: 2 }}>
                          <Box display="flex" alignItems="center" mb={1}>
                            <Email sx={{ fontSize: 16, mr: 1, color: 'text.secondary' }} />
                            <Typography variant="body2" noWrap>{user.email}</Typography>
                          </Box>
                        </Box>
                      </CardContent>
                      <CardActions>
                        <Button size="small" onClick={() => handleOpenDialog(user)}>Modifier le rôle</Button>
                        <Button size="small" color="error" onClick={() => handleDelete(user.id)}>Supprimer</Button>
                      </CardActions>
                    </Card>
                  </motion.div>
                </Grid>
              );
            })}
          </Grid>
        ) : (
          <Paper sx={{ height: 600, width: '100%' }}>
            <DataGrid 
              rows={filteredUsers} 
              columns={columns} 
              pageSize={10} 
              rowsPerPageOptions={[10, 25, 50]} 
              disableSelectionOnClick 
            />
          </Paper>
        )}

        {/* Role Change Dialog */}
        <Dialog open={openDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
          <DialogTitle>Modifier le rôle de l'utilisateur</DialogTitle>
          <DialogContent>
            {selectedUser && (
              <Box>
                <Typography variant="body1" gutterBottom sx={{ mb: 3 }}>
                  Modifier le rôle de <strong>{selectedUser.firstname} {selectedUser.lastname}</strong>
                </Typography>
                <FormControl fullWidth>
                  <InputLabel>Rôle</InputLabel>
                  <Select value={selectedRole} label="Rôle" onChange={(e) => setSelectedRole(e.target.value)}>
                    {roles.map(role => (
                      <MenuItem key={role.value} value={role.value}>
                        <Box display="flex" alignItems="center">{role.icon}<Box ml={1}>{role.label}</Box></Box>
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Box>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>Annuler</Button>
            <Button onClick={handleRoleChange} variant="contained" color="primary">Confirmer</Button>
          </DialogActions>
        </Dialog>
      </motion.div>
    </Container>
  );
}

export default Users;