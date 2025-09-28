import { format, parseISO, differenceInDays } from 'date-fns';
import { fr } from 'date-fns/locale';

export const formatDate = (date) => {
  if (!date) return 'N/A';
  try {
    const parsedDate = typeof date === 'string' ? parseISO(date) : date;
    return format(parsedDate, 'dd/MM/yyyy', { locale: fr });
  } catch {
    return 'N/A';
  }
};

export const formatDateTime = (date) => {
  if (!date) return 'N/A';
  try {
    const parsedDate = typeof date === 'string' ? parseISO(date) : date;
    return format(parsedDate, 'dd/MM/yyyy HH:mm', { locale: fr });
  } catch {
    return 'N/A';
  }
};

export const getDaysRemaining = (targetDate) => {
  if (!targetDate) return null;
  const target = typeof targetDate === 'string' ? parseISO(targetDate) : targetDate;
  return differenceInDays(target, new Date());
};

export const getStatusColor = (status) => {
  const colors = {
    'NOUVEAU': 'primary',
    'EN_COURS': 'info',
    'EN_PRODUCTION': 'warning',
    'TERMINE': 'success',
    'ANNULE': 'danger',
    'COMPLETE': 'success',
    'BLOQUE': 'danger',
    'EN_ATTENTE': 'secondary'
  };
  return colors[status] || 'secondary';
};

export const getPriorityColor = (priority) => {
  const colors = {
    'BASSE': 'secondary',
    'NORMALE': 'primary',
    'HAUTE': 'warning',
    'URGENTE': 'danger'
  };
  return colors[priority] || 'secondary';
};

export const formatCurrency = (amount, currency = 'EUR') => {
  if (!amount) return '0.00 €';
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: currency
  }).format(amount);
};