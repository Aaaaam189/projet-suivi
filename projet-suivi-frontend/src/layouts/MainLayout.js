import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import {
  Box,
  Drawer,
  AppBar,
  Toolbar,
  List,
  Typography,
  Divider,
  IconButton,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Badge,
  Breadcrumbs,
  Link,
  Chip,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard,
  Assignment,
  People,
  Business,
  ShoppingCart,
  LocalShipping,
  Description,
  Notifications,
  AccountCircle,
  Logout,
  ChevronLeft,
  SupervisorAccount,
  Factory,
  LocalShippingOutlined,
  Inventory,
} from '@mui/icons-material';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../store/authSlice';
import userService from '../services/userService';

const drawerWidth = 240;

function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const [open, setOpen] = useState(true);
  const [anchorEl, setAnchorEl] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);

  const reduxUser = useSelector((state) => state.auth.user);
  const unreadCount = useSelector((state) => state.notifications.unreadCount);

  // Fetch current user from API or fallback to Redux
  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const data = await userService.getCurrentUser();
        setCurrentUser(data);
      } catch (err) {
        if (reduxUser) setCurrentUser(reduxUser);
      }
    };
    if (reduxUser) fetchCurrentUser();
  }, [reduxUser]);

  const isAdmin = currentUser?.role === 'ROLE_ADMIN';

  // DEBUG: Log current user and role
  console.log('Current User:', currentUser);
  console.log('User Role:', currentUser?.role);

  // Sidebar menu mapping by role - MATCHING BACKEND ROLES
  const getMenuItems = () => {
    const role = currentUser?.role || reduxUser?.role;
    const items = [];

    console.log('Building menu for role:', role);

    // Everyone sees Dashboard
    items.push({ text: 'Tableau de bord', icon: <Dashboard />, path: '/dashboard' });

    // UPDATED: Projects - All users except ROLE_EMPLOYEE
    if (role && role !== 'ROLE_EMPLOYEE') {
      items.push({ text: 'Projets', icon: <Assignment />, path: '/projects' });
      console.log('Added Projects to menu for role:', role);
    }

    // Nomenclature - Admin, Chef Projet, Acheteur
    if (['ROLE_ADMIN', 'ROLE_CHEF_PROJET', 'ROLE_ACHETEUR'].includes(role)) {
      items.push({ text: 'Nomenclature', icon: <Inventory />, path: '/nomenclature' });
      console.log('Added Nomenclature to menu for role:', role);
    }

    // Clients - Admin, Chef Projet
    if (['ROLE_ADMIN', 'ROLE_CHEF_PROJET'].includes(role)) {
      items.push({ text: 'Clients', icon: <People />, path: '/clients' });
    }

    // Suppliers - Admin, Acheteur
    if (['ROLE_ADMIN', 'ROLE_ACHETEUR'].includes(role)) {
      items.push({ text: 'Fournisseurs', icon: <Business />, path: '/suppliers' });
    }

    // Purchase Orders - Admin, Acheteur, Chef Projet
    if (['ROLE_ADMIN', 'ROLE_ACHETEUR', 'ROLE_CHEF_PROJET'].includes(role)) {
      items.push({ text: 'Bons de commande', icon: <ShoppingCart />, path: '/purchase-orders' });
    }

    // Receptions - Admin, Acheteur, Logistique
    if (['ROLE_ADMIN', 'ROLE_ACHETEUR', 'ROLE_LOGISTIQUE'].includes(role)) {
      items.push({ text: 'Réceptions', icon: <LocalShipping />, path: '/receptions' });
    }

    // Production - Admin, Responsable Production, Chef Projet
    if (['ROLE_ADMIN', 'ROLE_RESPONSABLE_PRODUCTION', 'ROLE_CHEF_PROJET'].includes(role)) {
      items.push({ text: 'Production', icon: <Factory />, path: '/production' });
    }

    // Expeditions - Admin, Logistique, Chef Projet
    if (['ROLE_ADMIN', 'ROLE_LOGISTIQUE', 'ROLE_CHEF_PROJET'].includes(role)) {
      items.push({ text: 'Expéditions', icon: <LocalShippingOutlined />, path: '/expeditions' });
    }

    // Documents - Everyone except ROLE_EMPLOYEE
    if (role && role !== 'ROLE_EMPLOYEE') {
      items.push({ text: 'Documents', icon: <Description />, path: '/documents' });
    }

    // Users - Admin only
    if (isAdmin) {
      items.push({ text: 'Utilisateurs', icon: <SupervisorAccount />, path: '/users' });
    }

    console.log('Final menu items:', items);
    return items;
  };

  const menuItems = getMenuItems();

  const handleDrawerToggle = () => setOpen(!open);
  const handleProfileMenuOpen = (event) => setAnchorEl(event.currentTarget);
  const handleProfileMenuClose = () => setAnchorEl(null);
  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const getBreadcrumbs = () => {
    const pathnames = location.pathname.split('/').filter(Boolean);
    return pathnames.map((value, index) => {
      const to = `/${pathnames.slice(0, index + 1).join('/')}`;
      const isLast = index === pathnames.length - 1;
      const translate = (val) => {
        switch (val) {
          case 'dashboard': return 'Tableau de bord';
          case 'projects': return 'Projets';
          case 'nomenclature': return 'Nomenclature';
          case 'clients': return 'Clients';
          case 'suppliers': return 'Fournisseurs';
          case 'purchase-orders': return 'Bons de commande';
          case 'receptions': return 'Réceptions';
          case 'production': return 'Production';
          case 'expeditions': return 'Expéditions';
          case 'documents': return 'Documents';
          case 'users': return 'Utilisateurs';
          case 'new': return 'Nouveau';
          default: return val.charAt(0).toUpperCase() + val.slice(1);
        }
      };

      return isLast ? (
        <Typography key={to} color="text.primary">{translate(value)}</Typography>
      ) : (
        <Link
          key={to}
          underline="hover"
          color="inherit"
          href={to}
          onClick={(e) => { e.preventDefault(); navigate(to); }}
        >
          {translate(value)}
        </Link>
      );
    });
  };

  // Get role display name
  const getRoleDisplayName = () => {
    switch(currentUser?.role) {
      case 'ROLE_ADMIN': return 'Administrateur';
      case 'ROLE_CHEF_PROJET': return 'Chef de Projet';
      case 'ROLE_ACHETEUR': return 'Acheteur';
      case 'ROLE_LOGISTIQUE': return 'Logistique';
      case 'ROLE_RESPONSABLE_PRODUCTION': return 'Responsable Production';
      case 'ROLE_EMPLOYEE': return 'Employé';
      default: return currentUser?.role || 'Utilisateur';
    }
  };

  // Get role color
  const getRoleColor = () => {
    switch(currentUser?.role) {
      case 'ROLE_ADMIN': return 'error';
      case 'ROLE_CHEF_PROJET': return 'primary';
      case 'ROLE_ACHETEUR': return 'secondary';
      case 'ROLE_LOGISTIQUE': return 'info';
      case 'ROLE_RESPONSABLE_PRODUCTION': return 'warning';
      case 'ROLE_EMPLOYEE': return 'default';
      default: return 'default';
    }
  };

  return (
    <Box sx={{ display: 'flex' }}>
      {/* AppBar - This is the blue bar at the top */}
      <AppBar
        position="fixed"
        sx={{
          zIndex: (theme) => theme.zIndex.drawer + 1,
          transition: (theme) => theme.transitions.create(['width', 'margin'], {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.leavingScreen,
          }),
          ...(open && {
            marginLeft: drawerWidth,
            width: `calc(100% - ${drawerWidth}px)`,
            transition: (theme) => theme.transitions.create(['width', 'margin'], {
              easing: theme.transitions.easing.sharp,
              duration: theme.transitions.duration.enteringScreen,
            }),
          }),
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            onClick={handleDrawerToggle}
            edge="start"
            sx={{ marginRight: 2 }}
          >
            {open ? <ChevronLeft /> : <MenuIcon />}
          </IconButton>

          <Typography variant="h6" noWrap sx={{ flexGrow: 1 }}>
            Suivi de Projet
          </Typography>

          {/* Role Display */}
          {currentUser?.role && (
            <Chip 
              label={getRoleDisplayName()} 
              size="small" 
              color={getRoleColor()} 
              sx={{ mr: 2, color: 'white' }} 
            />
          )}

          <IconButton color="inherit" onClick={() => navigate('/notifications')} sx={{ mr: 2 }}>
            <Badge badgeContent={unreadCount} color="error">
              <Notifications />
            </Badge>
          </IconButton>

          <IconButton onClick={handleProfileMenuOpen} color="inherit">
            <AccountCircle />
          </IconButton>

          <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleProfileMenuClose}>
            {/* Removed Profile and Settings options */}
            {isAdmin && (
              <MenuItem onClick={() => { navigate('/users'); handleProfileMenuClose(); }}>
                <ListItemIcon><SupervisorAccount fontSize="small" /></ListItemIcon>
                Gérer les Utilisateurs
              </MenuItem>
            )}
            <Divider />
            <MenuItem onClick={handleLogout}>
              <ListItemIcon><Logout fontSize="small" /></ListItemIcon>
              Déconnexion
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      {/* Sidebar Drawer */}
      <Drawer
        variant="persistent"
        open={open}
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          '& .MuiDrawer-paper': { width: drawerWidth, boxSizing: 'border-box' },
        }}
      >
        <Toolbar />
        <Box sx={{ overflow: 'auto' }}>
          <List>
            {menuItems.map((item) => (
              <ListItem key={item.text} disablePadding>
                <ListItemButton
                  selected={location.pathname === item.path}
                  onClick={() => navigate(item.path)}
                >
                  <ListItemIcon>{item.icon}</ListItemIcon>
                  <ListItemText primary={item.text} />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        </Box>
      </Drawer>

      {/* Main Content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          transition: (theme) => theme.transitions.create('margin', {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.leavingScreen,
          }),
          marginLeft: open ? 0 : `-${drawerWidth}px`,
          ...(open && {
            transition: (theme) => theme.transitions.create('margin', {
              easing: theme.transitions.easing.easeOut,
              duration: theme.transitions.duration.enteringScreen,
            }),
            marginLeft: 0,
          }),
        }}
      >
        <Toolbar />
        <Breadcrumbs aria-label="breadcrumb" sx={{ mb: 2 }}>
          <Link
            underline="hover"
            color="inherit"
            href="/"
            onClick={(e) => { e.preventDefault(); navigate('/dashboard'); }}
          >
            Tableau de bord
          </Link>
          {getBreadcrumbs()}
        </Breadcrumbs>

        {/* Outlet renders the active page */}
        <Outlet />
      </Box>
    </Box>
  );
}

export default MainLayout;