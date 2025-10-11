import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { CssBaseline } from '@mui/material';
import { SnackbarProvider } from 'notistack';
import { Provider, useSelector } from 'react-redux';
import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { store } from './store/store';
import { LanguageProvider, useLanguage } from './contexts/LanguageContext';
import LanguageSwitcher from './components/LanguageSwitcher';

// Auth Components
import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';
import ForgotPassword from './pages/auth/ForgotPassword';
import VerifyEmail from './pages/auth/VerifyEmail';
import ResetPassword from './pages/auth/ResetPassword';

// Layout Components
import MainLayout from './layouts/MainLayout';
import PrivateRoute from './components/PrivateRoute';

// Dashboard & Main Pages
import Dashboard from './pages/Dashboard';
import Projects from './pages/projects/Projects';
import ProjectDetail from './pages/projects/ProjectDetail';
import CreateProject from './pages/projects/CreateProject'; // Fixed import
import Clients from './pages/clients/Clients';
import Suppliers from './pages/suppliers/Suppliers';
import PurchaseOrders from './pages/orders/PurchaseOrders';
import Receptions from './pages/receptions/Receptions';
import Documents from './pages/documents/Documents';
import Notifications from './pages/Notifications';
import Profile from './pages/Profile';
import Reports from './pages/Reports';
import Users from './pages/users/Users'; 
import Production from './pages/production/Production';
import Expeditions from './pages/expeditions/Expeditions';
import Nomenclatures from './pages/nomenclature/Nomenclatures';

// Create theme with language-aware font selection
const createAppTheme = (language = 'fr') => createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1976d2',
      light: '#42a5f5',
      dark: '#1565c0',
    },
    secondary: {
      main: '#dc004e',
      light: '#f50057',
      dark: '#c51162',
    },
    background: {
      default: '#f5f5f5',
      paper: '#ffffff',
    },
  },
  typography: {
    fontFamily: language === 'fr' 
      ? '"Inter", "Roboto", "Helvetica", "Arial", sans-serif'
      : '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          borderRadius: 8,
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 12,
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
  },
});

// Theme Provider that responds to language changes
function LanguageAwareThemeProvider({ children }) {
  const { language } = useLanguage();
  const theme = React.useMemo(() => createAppTheme(language), [language]);
  
  return (
    <ThemeProvider theme={theme}>
      {children}
    </ThemeProvider>
  );
}

// Global Language Switcher Component
function GlobalLanguageSwitcher() {
  const isAuthenticated = useSelector((state) => state.auth?.isAuthenticated);
  const location = window.location.pathname;
  const isAuthPage = ['/login', '/signup', '/forgot-password', '/verify-email', '/reset-password'].some(
    path => location.startsWith(path)
  );
  if (isAuthPage || !isAuthenticated) {
    return <LanguageSwitcher position="topRight" size="medium" />;
  }
  return null;
}

function AppRoutes() {
  const isAuthenticated = useSelector((state) => state.auth?.isAuthenticated);

  return (
    <>
      <GlobalLanguageSwitcher />
      <Routes>
        {/* Public Auth Routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/reset_password" element={<ResetPassword />} />

        <Route path="/test" element={<div>Test Route Working!</div>} />

        {/* Root redirect */}
        <Route
          path="/"
          element={
            isAuthenticated ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />
          }
        />

        {/* Protected Routes */}
        <Route element={<PrivateRoute />}>
          <Route element={<MainLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />

            {/* Projects */}
            <Route path="/projects" element={<Projects />} />
            <Route path="/project-detail/:id" element={<ProjectDetail />} />
            <Route path="/projects/new" element={<CreateProject />} /> {/* Fixed route */}

            {/* Nomenclature */}
            <Route path="/nomenclature" element={<Nomenclatures />} />

            {/* Clients & Suppliers */}
            <Route path="/clients" element={<Clients />} />
            <Route path="/suppliers" element={<Suppliers />} />

            {/* Orders & Receptions */}
            <Route path="/purchase-orders" element={<PurchaseOrders />} />
            <Route path="/receptions" element={<Receptions />} />
            <Route path="/production" element={<Production />} />
            <Route path="/expeditions" element={<Expeditions />} />

            {/* Documents & Others */}
            <Route path="/documents" element={<Documents />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/reports" element={<Reports />} />

            {/* Users - Admin Only */}
            <Route path="/users" element={<Users />} />
          </Route>
        </Route>

        {/* 404 fallback */}
        <Route
          path="*"
          element={
            isAuthenticated ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />
          }
        />
      </Routes>
    </>
  );
}

function App() {
  return (
    <Provider store={store}>
      <LanguageProvider>
        <LanguageAwareThemeProvider>
          <LocalizationProvider 
            dateAdapter={AdapterDayjs}
            adapterLocale="fr"
          >
            <CssBaseline />
            <SnackbarProvider
              maxSnack={3}
              anchorOrigin={{
                vertical: 'top',
                horizontal: 'right',
              }}
              style={{ marginTop: '80px' }}
            >
              <Router>
                <AppRoutes />
              </Router>
            </SnackbarProvider>
          </LocalizationProvider>
        </LanguageAwareThemeProvider>
      </LanguageProvider>
    </Provider>
  );
}

export default App;