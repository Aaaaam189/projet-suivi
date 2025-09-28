import React, { useState, useEffect } from 'react';
import {
  Container,
  Paper,
  Typography,
  Box,
  Grid,
  Card,
  CardContent,
  Button,
  CircularProgress,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  TextField,
  Alert,
  IconButton,
} from '@mui/material';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  Assessment,
  TrendingUp,
  Euro,
  People,
  Assignment,
  Download,
  DateRange,
  Refresh,
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { useSnackbar } from 'notistack';
import dataService from '../services/dataService';
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { fr } from 'date-fns/locale';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

function Reports() {
  const { enqueueSnackbar } = useSnackbar();
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('month');
  const [startDate, setStartDate] = useState(startOfMonth(new Date()).toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(endOfMonth(new Date()).toISOString().split('T')[0]);
  
  // Statistics data
  const [stats, setStats] = useState({
    totalProjects: 0,
    activeProjects: 0,
    completedProjects: 0,
    totalClients: 0,
    totalSuppliers: 0,
    totalOrders: 0,
    totalAmount: 0,
    totalDocuments: 0,
  });

  // Chart data
  const [projectsByStatus, setProjectsByStatus] = useState([]);
  const [ordersByMonth, setOrdersByMonth] = useState([]);
  const [topSuppliers, setTopSuppliers] = useState([]);
  const [projectProgress, setProjectProgress] = useState([]);

  useEffect(() => {
    loadReportData();
  }, [startDate, endDate]);

  const loadReportData = async () => {
    setLoading(true);
    try {
      // Load all necessary data
      const [projects, clients, suppliers, orders, documents, receptions] = await Promise.all([
        dataService.getAllProjects(),
        dataService.getAllClients(),
        dataService.getAllSuppliers(),
        dataService.getAllPurchaseOrders(),
        dataService.getAllDocuments().catch(() => []),
        dataService.getAllReceptions(),
      ]);

      // Calculate statistics
      const projectsArray = Array.isArray(projects) ? projects : [];
      const clientsArray = Array.isArray(clients) ? clients : [];
      const suppliersArray = Array.isArray(suppliers) ? suppliers : [];
      const ordersArray = Array.isArray(orders) ? orders : [];
      const documentsArray = Array.isArray(documents) ? documents : [];

      setStats({
        totalProjects: projectsArray.length,
        activeProjects: projectsArray.filter(p => p.statut === 'EN_COURS').length,
        completedProjects: projectsArray.filter(p => p.statut === 'TERMINE').length,
        totalClients: clientsArray.filter(c => c.actif).length,
        totalSuppliers: suppliersArray.filter(s => s.actif).length,
        totalOrders: ordersArray.length,
        totalAmount: ordersArray.reduce((sum, o) => sum + (o.montantTotal || 0), 0),
        totalDocuments: documentsArray.length,
      });

      // Prepare projects by status data
      const statusCounts = {};
      projectsArray.forEach(project => {
        const status = project.statut || 'NON_DEFINI';
        statusCounts[status] = (statusCounts[status] || 0) + 1;
      });
      setProjectsByStatus(
        Object.entries(statusCounts).map(([name, value]) => ({ name, value }))
      );

      // Prepare orders by month data (last 6 months)
      const monthlyOrders = {};
      for (let i = 5; i >= 0; i--) {
        const month = format(subMonths(new Date(), i), 'MMM yyyy', { locale: fr });
        monthlyOrders[month] = 0;
      }
      
      ordersArray.forEach(order => {
        if (order.dateCommande) {
          const month = format(new Date(order.dateCommande), 'MMM yyyy', { locale: fr });
          if (monthlyOrders.hasOwnProperty(month)) {
            monthlyOrders[month] += order.montantTotal || 0;
          }
        }
      });
      
      setOrdersByMonth(
        Object.entries(monthlyOrders).map(([month, montant]) => ({ month, montant }))
      );

      // Prepare top suppliers data
      const supplierOrders = {};
      ordersArray.forEach(order => {
        if (order.fournisseurNom) {
          supplierOrders[order.fournisseurNom] = (supplierOrders[order.fournisseurNom] || 0) + 1;
        }
      });
      
      setTopSuppliers(
        Object.entries(supplierOrders)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([name, orders]) => ({ name, orders }))
      );

      // Prepare project progress data
      const progressData = projectsArray.slice(0, 10).map(project => ({
        name: project.nom || 'Sans nom',
        avancement: project.avancement || 0,
      }));
      setProjectProgress(progressData);

    } catch (error) {
      enqueueSnackbar('Erreur lors du chargement des données', { variant: 'error' });
      console.error('Error loading report data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePeriodChange = (period) => {
    setSelectedPeriod(period);
    const now = new Date();
    
    switch (period) {
      case 'week':
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - now.getDay());
        setStartDate(weekStart.toISOString().split('T')[0]);
        setEndDate(now.toISOString().split('T')[0]);
        break;
      case 'month':
        setStartDate(startOfMonth(now).toISOString().split('T')[0]);
        setEndDate(endOfMonth(now).toISOString().split('T')[0]);
        break;
      case 'quarter':
        const quarterStart = new Date(now);
        quarterStart.setMonth(Math.floor(now.getMonth() / 3) * 3, 1);
        const quarterEnd = new Date(quarterStart);
        quarterEnd.setMonth(quarterStart.getMonth() + 3, 0);
        setStartDate(quarterStart.toISOString().split('T')[0]);
        setEndDate(quarterEnd.toISOString().split('T')[0]);
        break;
      case 'year':
        setStartDate(`${now.getFullYear()}-01-01`);
        setEndDate(`${now.getFullYear()}-12-31`);
        break;
      default:
        break;
    }
  };

  const handleExportReport = () => {
    enqueueSnackbar('Fonctionnalité d\'export en cours de développement', { variant: 'info' });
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
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4" fontWeight="bold">
            Rapports et Statistiques
          </Typography>
          <Box>
            <IconButton onClick={loadReportData} sx={{ mr: 1 }}>
              <Refresh />
            </IconButton>
            <Button
              variant="contained"
              startIcon={<Download />}
              onClick={handleExportReport}
              sx={{
                background: 'linear-gradient(45deg, #1976d2 30%, #42a5f5 90%)',
                boxShadow: '0 3px 5px 2px rgba(33, 150, 243, .3)',
              }}
            >
              Exporter
            </Button>
          </Box>
        </Box>

        {/* Period Selection */}
        <Paper sx={{ p: 2, mb: 3 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={3}>
              <FormControl fullWidth>
                <InputLabel>Période</InputLabel>
                <Select
                  value={selectedPeriod}
                  onChange={(e) => handlePeriodChange(e.target.value)}
                  label="Période"
                >
                  <MenuItem value="week">Cette semaine</MenuItem>
                  <MenuItem value="month">Ce mois</MenuItem>
                  <MenuItem value="quarter">Ce trimestre</MenuItem>
                  <MenuItem value="year">Cette année</MenuItem>
                  <MenuItem value="custom">Personnalisé</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            {selectedPeriod === 'custom' && (
              <>
                <Grid item xs={12} md={3}>
                  <TextField
                    fullWidth
                    type="date"
                    label="Date de début"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>
                <Grid item xs={12} md={3}>
                  <TextField
                    fullWidth
                    type="date"
                    label="Date de fin"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    InputLabelProps={{ shrink: true }}
                  />
                </Grid>
              </>
            )}
          </Grid>
        </Paper>

        {/* Statistics Cards */}
        <Grid container spacing={3} mb={3}>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography color="text.secondary" gutterBottom>
                      Projets actifs
                    </Typography>
                    <Typography variant="h4">
                      {stats.activeProjects}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      sur {stats.totalProjects} total
                    </Typography>
                  </Box>
                  <Assignment sx={{ fontSize: 40, color: 'primary.main' }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography color="text.secondary" gutterBottom>
                      Clients actifs
                    </Typography>
                    <Typography variant="h4">
                      {stats.totalClients}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      clients
                    </Typography>
                  </Box>
                  <People sx={{ fontSize: 40, color: 'success.main' }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography color="text.secondary" gutterBottom>
                      Commandes
                    </Typography>
                    <Typography variant="h4">
                      {stats.totalOrders}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      bons de commande
                    </Typography>
                  </Box>
                  <TrendingUp sx={{ fontSize: 40, color: 'info.main' }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography color="text.secondary" gutterBottom>
                      Montant total
                    </Typography>
                    <Typography variant="h4">
                      {new Intl.NumberFormat('fr-FR', {
                        style: 'currency',
                        currency: 'EUR',
                        minimumFractionDigits: 0,
                      }).format(stats.totalAmount)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      en commandes
                    </Typography>
                  </Box>
                  <Euro sx={{ fontSize: 40, color: 'warning.main' }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Charts */}
        <Grid container spacing={3}>
          {/* Projects by Status */}
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Projets par statut
              </Typography>
              {projectsByStatus.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={projectsByStatus}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={(entry) => `${entry.name}: ${entry.value}`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {projectsByStatus.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <Alert severity="info">Aucune donnée disponible</Alert>
              )}
            </Paper>
          </Grid>

          {/* Orders by Month */}
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Commandes par mois
              </Typography>
              {ordersByMonth.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={ordersByMonth}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip formatter={(value) => new Intl.NumberFormat('fr-FR', {
                      style: 'currency',
                      currency: 'EUR',
                    }).format(value)} />
                    <Legend />
                    <Bar dataKey="montant" fill="#8884d8" name="Montant (€)" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <Alert severity="info">Aucune donnée disponible</Alert>
              )}
            </Paper>
          </Grid>

          {/* Top Suppliers */}
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Top 5 Fournisseurs
              </Typography>
              {topSuppliers.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={topSuppliers} layout="horizontal">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="name" type="category" width={100} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="orders" fill="#00C49F" name="Nombre de commandes" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <Alert severity="info">Aucune donnée disponible</Alert>
              )}
            </Paper>
          </Grid>

          {/* Project Progress */}
          <Grid item xs={12} md={6}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Avancement des projets
              </Typography>
              {projectProgress.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={projectProgress} layout="horizontal">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" domain={[0, 100]} />
                    <YAxis dataKey="name" type="category" width={100} />
                    <Tooltip formatter={(value) => `${value}%`} />
                    <Legend />
                    <Bar dataKey="avancement" fill="#FFBB28" name="Avancement (%)" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <Alert severity="info">Aucune donnée disponible</Alert>
              )}
            </Paper>
          </Grid>

          {/* Summary Table */}
          <Grid item xs={12}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>
                Résumé général
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} md={4}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                        Projets
                      </Typography>
                      <Typography variant="body1">
                        • Total: {stats.totalProjects}
                      </Typography>
                      <Typography variant="body1">
                        • En cours: {stats.activeProjects}
                      </Typography>
                      <Typography variant="body1">
                        • Terminés: {stats.completedProjects}
                      </Typography>
                      <Typography variant="body1">
                        • Taux de complétion: {stats.totalProjects > 0 
                          ? Math.round((stats.completedProjects / stats.totalProjects) * 100) 
                          : 0}%
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} md={4}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                        Ressources
                      </Typography>
                      <Typography variant="body1">
                        • Clients actifs: {stats.totalClients}
                      </Typography>
                      <Typography variant="body1">
                        • Fournisseurs actifs: {stats.totalSuppliers}
                      </Typography>
                      <Typography variant="body1">
                        • Documents: {stats.totalDocuments}
                      </Typography>
                      <Typography variant="body1">
                        • Bons de commande: {stats.totalOrders}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                <Grid item xs={12} md={4}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                        Financier
                      </Typography>
                      <Typography variant="body1">
                        • Montant total des commandes: {new Intl.NumberFormat('fr-FR', {
                          style: 'currency',
                          currency: 'EUR',
                        }).format(stats.totalAmount)}
                      </Typography>
                      <Typography variant="body1">
                        • Moyenne par commande: {stats.totalOrders > 0 
                          ? new Intl.NumberFormat('fr-FR', {
                              style: 'currency',
                              currency: 'EUR',
                            }).format(stats.totalAmount / stats.totalOrders)
                          : '0 €'}
                      </Typography>
                      <Typography variant="body1">
                        • Nombre de commandes: {stats.totalOrders}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
            </Paper>
          </Grid>
        </Grid>

        {/* Export Options */}
        <Paper sx={{ p: 3, mt: 3 }}>
          <Typography variant="h6" gutterBottom>
            Options d'export
          </Typography>
          <Alert severity="info" sx={{ mb: 2 }}>
            Les fonctionnalités d'export seront bientôt disponibles. Vous pourrez exporter les rapports en PDF, Excel et CSV.
          </Alert>
          <Grid container spacing={2}>
            <Grid item>
              <Button variant="outlined" disabled startIcon={<Assessment />}>
                Export PDF
              </Button>
            </Grid>
            <Grid item>
              <Button variant="outlined" disabled startIcon={<Assessment />}>
                Export Excel
              </Button>
            </Grid>
            <Grid item>
              <Button variant="outlined" disabled startIcon={<Assessment />}>
                Export CSV
              </Button>
            </Grid>
          </Grid>
        </Paper>
      </motion.div>
    </Container>
  );
}

export default Reports;