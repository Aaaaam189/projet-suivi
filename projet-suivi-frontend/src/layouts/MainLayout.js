import React, { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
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
  Avatar,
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
  Settings,
  Logout,
  ChevronLeft,
  Assessment,
  SupervisorAccount, // Icon for user management
} from '@mui/icons-material';
import { useDispatch, useSelector } from 'react-redux';
import { useLanguage } from '../contexts/LanguageContext';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { logout } from '../store/authSlice';
import userService from '../services/userService';

const drawerWidth = 240;

function MainLayout() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const [open, setOpen] = useState(true);
  const [anchorEl, setAnchorEl] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const user = useSelector((state) => state.auth.user);
  console.log("=== CURRENT USER FROM REDUX ===", user);
  console.log("Role string:", JSON.stringify(user?.role));

  const unreadCount = useSelector((state) => state.notifications.unreadCount);

  // Fetch current user details to check role
  useEffect(() => {
  const fetchCurrentUser = async () => {
    console.log('Fetching current user...');
    try {
      const userData = await userService.getCurrentUser();
      console.log('User data received:', userData);
      console.log('User role:', userData?.role);
      setCurrentUser(userData);
    } catch (error) {
      console.error('Error fetching user data:', error);
      // If the API call fails, try to get user from Redux store
      if (user) {
        console.log('Using user from Redux store:', user);
        setCurrentUser(user);
      }
    }

  };
  
  if (user) {
    fetchCurrentUser();
  }
}, [user]);

// Also add this right after you declare isAdmin:
const isAdmin = currentUser?.role === 'ROLE_ADMIN';
console.log('Current user:', currentUser);
console.log('Is admin?', isAdmin);

  // Base menu items
  const baseMenuItems = [
    { text: t('nav.dashboard'), icon: <Dashboard />, path: '/dashboard' },
    { text: t('nav.projects'), icon: <Assignment />, path: '/projects' },
    { text: t('nav.clients'), icon: <People />, path: '/clients' },
    { text: t('nav.suppliers'), icon: <Business />, path: '/suppliers' },
    { text: t('nav.orders'), icon: <ShoppingCart />, path: '/purchase-orders' },
    { text: t('nav.receptions'), icon: <LocalShipping />, path: '/receptions' },
    { text: t('nav.documents'), icon: <Description />, path: '/documents' },
    { text: t('nav.reports'), icon: <Assessment />, path: '/reports' },
    
  ];

  const menuItems = isAdmin 
  ? [...baseMenuItems, { text: 'Utilisateurs', icon: <SupervisorAccount />, path: '/users' }]
  : baseMenuItems;

  const handleDrawerToggle = () => {
    setOpen(!open);
  };

  const handleProfileMenuOpen = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleProfileMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const getBreadcrumbs = () => {
    const pathnames = location.pathname.split('/').filter((x) => x);
    return pathnames.map((value, index) => {
      const to = `/${pathnames.slice(0, index + 1).join('/')}`;
      const isLast = index === pathnames.length - 1;
      
      // Translate common path names
      const getTranslatedPath = (pathValue) => {
        switch(pathValue) {
          case 'dashboard': return t('nav.dashboard');
          case 'projects': return t('nav.projects');
          case 'clients': return t('nav.clients');
          case 'suppliers': return t('nav.suppliers');
          case 'purchase-orders': return t('nav.orders');
          case 'receptions': return t('nav.receptions');
          case 'documents': return t('nav.documents');
          case 'reports': return t('nav.reports');
          case 'profile': return t('nav.profile');
          case 'settings': return t('nav.settings');
          case 'notifications': return t('dashboard.notifications');
          case 'users': return t('nav.users') || 'Utilisateurs';
          case 'new': return t('projects.createNew');
          default: return value.charAt(0).toUpperCase() + value.slice(1);
        }
      };

      return isLast ? (
        <Typography key={to} color="text.primary">
          {getTranslatedPath(value)}
        </Typography>
      ) : (
        <Link
          key={to}
          underline="hover"
          color="inherit"
          href={to}
          onClick={(e) => {
            e.preventDefault();
            navigate(to);
          }}
        >
          {getTranslatedPath(value)}
        </Link>
      );
    });
  };

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar
        position="fixed"
        sx={{
          zIndex: (theme) => theme.zIndex.drawer + 1,
          transition: (theme) =>
            theme.transitions.create(['width', 'margin'], {
              easing: theme.transitions.easing.sharp,
              duration: theme.transitions.duration.leavingScreen,
            }),
          ...(open && {
            marginLeft: drawerWidth,
            width: `calc(100% - ${drawerWidth}px)`,
            transition: (theme) =>
              theme.transitions.create(['width', 'margin'], {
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
          
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
            {t('auth.projectManagement')}
          </Typography>

          {/* Admin Badge */}
          {isAdmin && (
            <Chip 
              label="Admin" 
              size="small" 
              color="error" 
              sx={{ mr: 2 }}
            />
          )}

          {/* Language Switcher in Navbar */}
          <Box sx={{ mr: 2 }}>
            <LanguageSwitcher 
              variant="button" 
              position="navbar" 
              size="small"
            />
          </Box>

          <IconButton
            color="inherit"
            onClick={() => navigate('/notifications')}
            sx={{ mr: 2 }}
          >
            <Badge badgeContent={unreadCount} color="error">
              <Notifications />
            </Badge>
          </IconButton>

          <IconButton
            onClick={handleProfileMenuOpen}
            color="inherit"
          >
            <AccountCircle />
          </IconButton>
          
          <Menu
            anchorEl={anchorEl}
            open={Boolean(anchorEl)}
            onClose={handleProfileMenuClose}
          >
            <MenuItem onClick={() => { navigate('/profile'); handleProfileMenuClose(); }}>
              <ListItemIcon>
                <AccountCircle fontSize="small" />
              </ListItemIcon>
              {t('nav.profile')}
            </MenuItem>
            <MenuItem onClick={() => { navigate('/settings'); handleProfileMenuClose(); }}>
              <ListItemIcon>
                <Settings fontSize="small" />
              </ListItemIcon>
              {t('nav.settings')}
            </MenuItem>
            {isAdmin && (
              <MenuItem onClick={() => { navigate('/users'); handleProfileMenuClose(); }}>
                <ListItemIcon>
                  <SupervisorAccount fontSize="small" />
                </ListItemIcon>
                {t('nav.users') || 'Gérer les Utilisateurs'}
              </MenuItem>
            )}
            <Divider />
            <MenuItem onClick={handleLogout}>
              <ListItemIcon>
                <Logout fontSize="small" />
              </ListItemIcon>
              {t('nav.logout')}
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      <Drawer
        variant="persistent"
        open={open}
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: drawerWidth,
            boxSizing: 'border-box',
          },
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

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          transition: (theme) =>
            theme.transitions.create('margin', {
              easing: theme.transitions.easing.sharp,
              duration: theme.transitions.duration.leavingScreen,
            }),
          marginLeft: open ? 0 : `-${drawerWidth}px`,
          ...(open && {
            transition: (theme) =>
              theme.transitions.create('margin', {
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
            onClick={(e) => {
              e.preventDefault();
              navigate('/dashboard');
            }}
          >
            {t('nav.dashboard')}
          </Link>
          {getBreadcrumbs()}
        </Breadcrumbs>
        <Outlet />
      </Box>
    </Box>
  );
}

export default MainLayout;