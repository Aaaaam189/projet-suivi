import React, { createContext, useState, useContext, useEffect } from 'react';

// Complete translation dictionaries
const translations = {
  fr: {
    // Authentication
    auth: {
      welcome: 'Bienvenue',
      signIn: 'Connexion',
      signUp: "S'inscrire",
      email: 'Email',
      password: 'Mot de passe',
      confirmPassword: 'Confirmer le mot de passe',
      firstName: 'Prénom',
      lastName: 'Nom',
      rememberMe: 'Se souvenir de moi',
      forgotPassword: 'Mot de passe oublié?',
      noAccount: "Vous n'avez pas de compte?",
      haveAccount: 'Vous avez déjà un compte?',
      signInButton: 'Se connecter',
      signUpButton: "S'inscrire",
      or: 'ou',
      signInWithGoogle: 'Se connecter avec Google',
      projectManagement: 'Gestion de Projets',
    },
    // Navigation
    nav: {
      dashboard: 'Tableau de bord',
      projects: 'Projets',
      clients: 'Clients',
      suppliers: 'Fournisseurs',
      orders: 'Commandes',
      receptions: 'Réceptions',
      documents: 'Documents',
      reports: 'Rapports',
      profile: 'Profil',
      settings: 'Paramètres',
      logout: 'Déconnexion',
    },
    // Dashboard
    dashboard: {
      title: 'Tableau de bord - Suivi des Projets',
      refresh: 'Actualiser',
      viewTimeline: 'Vue Timeline',
      viewKanban: 'Vue Kanban',
      filters: 'Filtres',
      all: 'Tous',
      thisWeek: 'Cette semaine',
      thisMonth: 'Ce mois',
      thisQuarter: 'Ce trimestre',
      client: 'Client',
      status: 'Statut',
      period: 'Période',
      totalProjects: 'Projets totaux',
      inProgress: 'En cours',
      completed: 'Terminés',
      delayed: 'En retard',
      activeMilestones: 'Jalons actifs',
      notifications: 'Notifications',
      noNotifications: 'Aucune notification',
      history: 'Historique',
      details: 'Détails',
      close: 'Fermer',
      new: 'Nouveau',
      onHold: 'En attente',
      cancelled: 'Annulé',
      deadline: 'Échéance',
      progress: 'Progression',
      milestoneToValidate: 'Jalon à valider',
      projectDelayed: 'Projet en retard',
      daysLeft: 'jours restants',
      daysLate: 'jours de retard',
      overview: 'Vue d\'ensemble',
      statistics: 'Statistiques',
    },
    // Projects
    projects: {
      title: 'Gestion des Projets',
      createNew: 'Nouveau Projet',
      projectId: 'Identifiant Projet',
      projectName: 'Nom du Projet',
      description: 'Description',
      clientName: 'Nom du Client',
      startDate: 'Date de Début',
      endDate: 'Date de Fin',
      estimatedEndDate: 'Date de Fin Estimée',
      projectType: 'Type de Projet',
      priority: 'Priorité',
      high: 'Haute',
      medium: 'Moyenne',
      low: 'Basse',
      manager: 'Chef de Projet',
      budget: 'Budget',
      actualCost: 'Coût Réel',
      phases: 'Phases',
      milestones: 'Jalons',
      timeline: 'Chronologie',
      ganttChart: 'Diagramme de Gantt',
      resources: 'Ressources',
      team: 'Équipe',
      attachments: 'Pièces Jointes',
    },
    // Milestones/Stages
    milestones: {
      title: 'Jalons du Projet',
      stage1: 'Saisie de la commande',
      stage2: 'Saisie de la nomenclature',
      stage3: 'Saisie des bons de commande',
      stage4: 'Réception des articles',
      stage5: 'Plans des articles',
      stage6: 'Production',
      stage7: 'Expédition',
      
      // Stage 1 - Order Entry
      orderEntry: {
        title: 'Saisie de la commande',
        clientInfo: 'Informations Client',
        orderReference: 'Référence Commande',
        projectType: 'Type de Projet',
        orderDate: 'Date de Commande',
        deliveryDate: 'Date de Livraison',
        specialInstructions: 'Instructions Spéciales',
      },
      
      // Stage 2 - Bill of Materials
      billOfMaterials: {
        title: 'Nomenclature',
        partsList: 'Liste des Pièces',
        partNumber: 'Numéro de Pièce',
        description: 'Description',
        quantity: 'Quantité',
        unit: 'Unité',
        supplier: 'Fournisseur',
        unitPrice: 'Prix Unitaire',
        totalPrice: 'Prix Total',
        category: 'Catégorie',
        importExcel: 'Importer Excel',
        exportExcel: 'Exporter Excel',
        addPart: 'Ajouter Pièce',
      },
      
      // Stage 3 - Purchase Orders
      purchaseOrders: {
        title: 'Bons de Commande',
        poNumber: 'Numéro BC',
        supplier: 'Fournisseur',
        orderDate: 'Date Commande',
        expectedDelivery: 'Livraison Prévue',
        totalAmount: 'Montant Total',
        status: 'Statut',
        sent: 'Envoyé',
        confirmed: 'Confirmé',
        received: 'Reçu',
        uploadPdf: 'Télécharger PDF',
        createPO: 'Créer BC',
        viewPO: 'Voir BC',
      },
      
      // Stage 4 - Reception
      reception: {
        title: 'Réception des Articles',
        deliveryDate: 'Date de Livraison',
        deliveryNote: 'Bon de Livraison',
        receivedQuantity: 'Quantité Reçue',
        expectedQuantity: 'Quantité Attendue',
        difference: 'Différence',
        quality: 'Qualité',
        conforming: 'Conforme',
        nonConforming: 'Non Conforme',
        damaged: 'Endommagé',
        validateReception: 'Valider Réception',
        stockLocation: 'Emplacement Stock',
        inspector: 'Contrôleur',
      },
      
      // Stage 5 - Technical Plans
      technicalPlans: {
        title: 'Plans des Articles',
        drawingNumber: 'Numéro de Plan',
        revision: 'Révision',
        fileName: 'Nom du Fichier',
        fileType: 'Type de Fichier',
        uploadDate: 'Date Upload',
        uploadedBy: 'Uploadé par',
        viewPlan: 'Voir Plan',
        downloadPlan: 'Télécharger Plan',
        uploadPlan: 'Uploader Plan',
        previewAvailable: 'Aperçu Disponible',
      },
      
      // Stage 6 - Production
      production: {
        title: 'Production',
        productionOrder: 'Ordre de Production',
        startDate: 'Date de Début',
        plannedEndDate: 'Date Fin Prévue',
        actualEndDate: 'Date Fin Réelle',
        operator: 'Opérateur',
        machine: 'Machine',
        productionStatus: 'Statut Production',
        notStarted: 'Pas Commencé',
        inProgress: 'En Cours',
        completed: 'Terminé',
        onHold: 'En Attente',
        qualityControl: 'Contrôle Qualité',
        quantityProduced: 'Quantité Produite',
        defectRate: 'Taux de Défaut',
      },
      
      // Stage 7 - Shipping
      shipping: {
        title: 'Expédition',
        shippingDate: 'Date d\'Expédition',
        carrier: 'Transporteur',
        trackingNumber: 'Numéro de Suivi',
        deliveryMethod: 'Mode de Livraison',
        packingList: 'Liste de Colisage',
        deliveryNote: 'Bon de Livraison',
        shippingCost: 'Coût d\'Expédition',
        recipient: 'Destinataire',
        address: 'Adresse',
        confirmShipment: 'Confirmer Expédition',
        shipped: 'Expédié',
        delivered: 'Livré',
      },
    },
    // Clients
    clients: {
      title: 'Gestion des Clients',
      addClient: 'Ajouter Client',
      clientCode: 'Code Client',
      companyName: 'Nom de l\'Entreprise',
      contactPerson: 'Personne de Contact',
      phone: 'Téléphone',
      email: 'Email',
      address: 'Adresse',
      city: 'Ville',
      zipCode: 'Code Postal',
      country: 'Pays',
      paymentTerms: 'Conditions de Paiement',
      creditLimit: 'Limite de Crédit',
      taxId: 'Numéro TVA',
      notes: 'Notes',
      activeProjects: 'Projets Actifs',
      totalProjects: 'Total Projets',
      lastOrder: 'Dernière Commande',
    },
    // Suppliers
    suppliers: {
      title: 'Gestion des Fournisseurs',
      addSupplier: 'Ajouter Fournisseur',
      supplierCode: 'Code Fournisseur',
      companyName: 'Nom de l\'Entreprise',
      contactPerson: 'Personne de Contact',
      phone: 'Téléphone',
      email: 'Email',
      address: 'Adresse',
      city: 'Ville',
      zipCode: 'Code Postal',
      country: 'Pays',
      paymentTerms: 'Conditions de Paiement',
      deliveryTerms: 'Conditions de Livraison',
      leadTime: 'Délai de Livraison',
      rating: 'Évaluation',
      categories: 'Catégories',
      certifications: 'Certifications',
      activeOrders: 'Commandes Actives',
      totalOrders: 'Total Commandes',
      lastOrder: 'Dernière Commande',
    },
    // Reports
    reports: {
      title: 'Rapports et Analyses',
      projectStatus: 'Statut des Projets',
      timelineReport: 'Rapport Chronologique',
      budgetAnalysis: 'Analyse Budgétaire',
      supplierPerformance: 'Performance Fournisseurs',
      productionReport: 'Rapport de Production',
      deliveryReport: 'Rapport de Livraison',
      generateReport: 'Générer Rapport',
      exportPdf: 'Exporter PDF',
      exportExcel: 'Exporter Excel',
      dateRange: 'Plage de Dates',
      from: 'Du',
      to: 'Au',
      includeCharts: 'Inclure Graphiques',
      summary: 'Résumé',
      detailed: 'Détaillé',
    },
    // Settings
    settings: {
      title: 'Paramètres',
      general: 'Général',
      users: 'Utilisateurs',
      roles: 'Rôles et Permissions',
      notifications: 'Notifications',
      backup: 'Sauvegarde',
      system: 'Système',
      language: 'Langue',
      timezone: 'Fuseau Horaire',
      dateFormat: 'Format de Date',
      currency: 'Devise',
      companyInfo: 'Informations Entreprise',
      logo: 'Logo',
      theme: 'Thème',
      dark: 'Sombre',
      light: 'Clair',
      auto: 'Automatique',
    },
    // User Management
    users: {
      title: 'Gestion des Utilisateurs',
      addUser: 'Ajouter Utilisateur',
      username: 'Nom d\'utilisateur',
      fullName: 'Nom Complet',
      role: 'Rôle',
      department: 'Département',
      active: 'Actif',
      inactive: 'Inactif',
      lastLogin: 'Dernière Connexion',
      permissions: 'Permissions',
      projectManager: 'Chef de Projet',
      buyer: 'Acheteur',
      productionManager: 'Responsable Production',
      logistics: 'Logistique',
      admin: 'Administrateur',
      readonly: 'Lecture Seule',
    },
    // File Management
    files: {
      upload: 'Télécharger',
      download: 'Télécharger',
      preview: 'Aperçu',
      fileName: 'Nom du Fichier',
      fileSize: 'Taille du Fichier',
      uploadDate: 'Date d\'Upload',
      fileType: 'Type de Fichier',
      maxSize: 'Taille Max',
      allowedFormats: 'Formats Autorisés',
      dragDrop: 'Glisser-déposer ou cliquer pour sélectionner',
    },
    // Common
    common: {
      save: 'Enregistrer',
      cancel: 'Annuler',
      delete: 'Supprimer',
      edit: 'Modifier',
      add: 'Ajouter',
      search: 'Rechercher',
      filter: 'Filtrer',
      export: 'Exporter',
      import: 'Importer',
      yes: 'Oui',
      no: 'Non',
      confirm: 'Confirmer',
      loading: 'Chargement...',
      error: 'Erreur',
      success: 'Succès',
      warning: 'Attention',
      info: 'Information',
      required: 'Obligatoire',
      optional: 'Facultatif',
      actions: 'Actions',
      details: 'Détails',
      close: 'Fermer',
      open: 'Ouvrir',
      next: 'Suivant',
      previous: 'Précédent',
      finish: 'Terminer',
      validate: 'Valider',
      reject: 'Rejeter',
      approve: 'Approuver',
      pending: 'En Attente',
      archived: 'Archivé',
      draft: 'Brouillon',
      published: 'Publié',
      created: 'Créé',
      updated: 'Modifié',
      deleted: 'Supprimé',
    },
  },
  en: {
    // Authentication
    auth: {
      welcome: 'Welcome',
      signIn: 'Sign In',
      signUp: 'Sign Up',
      email: 'Email',
      password: 'Password',
      confirmPassword: 'Confirm Password',
      firstName: 'First Name',
      lastName: 'Last Name',
      rememberMe: 'Remember me',
      forgotPassword: 'Forgot password?',
      noAccount: "Don't have an account?",
      haveAccount: 'Already have an account?',
      signInButton: 'Sign In',
      signUpButton: 'Sign Up',
      or: 'or',
      signInWithGoogle: 'Sign in with Google',
      projectManagement: 'Project Management',
    },
    // Navigation
    nav: {
      dashboard: 'Dashboard',
      projects: 'Projects',
      clients: 'Clients',
      suppliers: 'Suppliers',
      orders: 'Orders',
      receptions: 'Receptions',
      documents: 'Documents',
      reports: 'Reports',
      profile: 'Profile',
      settings: 'Settings',
      logout: 'Logout',
    },
    // Dashboard
    dashboard: {
      title: 'Dashboard - Project Tracking',
      refresh: 'Refresh',
      viewTimeline: 'Timeline View',
      viewKanban: 'Kanban View',
      filters: 'Filters',
      all: 'All',
      thisWeek: 'This week',
      thisMonth: 'This month',
      thisQuarter: 'This quarter',
      client: 'Client',
      status: 'Status',
      period: 'Period',
      totalProjects: 'Total Projects',
      inProgress: 'In Progress',
      completed: 'Completed',
      delayed: 'Delayed',
      activeMilestones: 'Active Milestones',
      notifications: 'Notifications',
      noNotifications: 'No notifications',
      history: 'History',
      details: 'Details',
      close: 'Close',
      new: 'New',
      onHold: 'On Hold',
      cancelled: 'Cancelled',
      deadline: 'Deadline',
      progress: 'Progress',
      milestoneToValidate: 'Milestone to validate',
      projectDelayed: 'Project delayed',
      daysLeft: 'days left',
      daysLate: 'days late',
      overview: 'Overview',
      statistics: 'Statistics',
    },
    // Projects
    projects: {
      title: 'Project Management',
      createNew: 'New Project',
      projectId: 'Project ID',
      projectName: 'Project Name',
      description: 'Description',
      clientName: 'Client Name',
      startDate: 'Start Date',
      endDate: 'End Date',
      estimatedEndDate: 'Estimated End Date',
      projectType: 'Project Type',
      priority: 'Priority',
      high: 'High',
      medium: 'Medium',
      low: 'Low',
      manager: 'Project Manager',
      budget: 'Budget',
      actualCost: 'Actual Cost',
      phases: 'Phases',
      milestones: 'Milestones',
      timeline: 'Timeline',
      ganttChart: 'Gantt Chart',
      resources: 'Resources',
      team: 'Team',
      attachments: 'Attachments',
    },
    // Milestones/Stages
    milestones: {
      title: 'Project Milestones',
      stage1: 'Order Entry',
      stage2: 'Bill of Materials',
      stage3: 'Purchase Orders',
      stage4: 'Reception',
      stage5: 'Technical Plans',
      stage6: 'Production',
      stage7: 'Shipping',
      
      // Stage 1 - Order Entry
      orderEntry: {
        title: 'Order Entry',
        clientInfo: 'Client Information',
        orderReference: 'Order Reference',
        projectType: 'Project Type',
        orderDate: 'Order Date',
        deliveryDate: 'Delivery Date',
        specialInstructions: 'Special Instructions',
      },
      
      // Stage 2 - Bill of Materials
      billOfMaterials: {
        title: 'Bill of Materials',
        partsList: 'Parts List',
        partNumber: 'Part Number',
        description: 'Description',
        quantity: 'Quantity',
        unit: 'Unit',
        supplier: 'Supplier',
        unitPrice: 'Unit Price',
        totalPrice: 'Total Price',
        category: 'Category',
        importExcel: 'Import Excel',
        exportExcel: 'Export Excel',
        addPart: 'Add Part',
      },
      
      // Stage 3 - Purchase Orders
      purchaseOrders: {
        title: 'Purchase Orders',
        poNumber: 'PO Number',
        supplier: 'Supplier',
        orderDate: 'Order Date',
        expectedDelivery: 'Expected Delivery',
        totalAmount: 'Total Amount',
        status: 'Status',
        sent: 'Sent',
        confirmed: 'Confirmed',
        received: 'Received',
        uploadPdf: 'Upload PDF',
        createPO: 'Create PO',
        viewPO: 'View PO',
      },
      
      // Stage 4 - Reception
      reception: {
        title: 'Reception',
        deliveryDate: 'Delivery Date',
        deliveryNote: 'Delivery Note',
        receivedQuantity: 'Received Quantity',
        expectedQuantity: 'Expected Quantity',
        difference: 'Difference',
        quality: 'Quality',
        conforming: 'Conforming',
        nonConforming: 'Non-Conforming',
        damaged: 'Damaged',
        validateReception: 'Validate Reception',
        stockLocation: 'Stock Location',
        inspector: 'Inspector',
      },
      
      // Stage 5 - Technical Plans
      technicalPlans: {
        title: 'Technical Plans',
        drawingNumber: 'Drawing Number',
        revision: 'Revision',
        fileName: 'File Name',
        fileType: 'File Type',
        uploadDate: 'Upload Date',
        uploadedBy: 'Uploaded By',
        viewPlan: 'View Plan',
        downloadPlan: 'Download Plan',
        uploadPlan: 'Upload Plan',
        previewAvailable: 'Preview Available',
      },
      
      // Stage 6 - Production
      production: {
        title: 'Production',
        productionOrder: 'Production Order',
        startDate: 'Start Date',
        plannedEndDate: 'Planned End Date',
        actualEndDate: 'Actual End Date',
        operator: 'Operator',
        machine: 'Machine',
        productionStatus: 'Production Status',
        notStarted: 'Not Started',
        inProgress: 'In Progress',
        completed: 'Completed',
        onHold: 'On Hold',
        qualityControl: 'Quality Control',
        quantityProduced: 'Quantity Produced',
        defectRate: 'Defect Rate',
      },
      
      // Stage 7 - Shipping
      shipping: {
        title: 'Shipping',
        shippingDate: 'Shipping Date',
        carrier: 'Carrier',
        trackingNumber: 'Tracking Number',
        deliveryMethod: 'Delivery Method',
        packingList: 'Packing List',
        deliveryNote: 'Delivery Note',
        shippingCost: 'Shipping Cost',
        recipient: 'Recipient',
        address: 'Address',
        confirmShipment: 'Confirm Shipment',
        shipped: 'Shipped',
        delivered: 'Delivered',
      },
    },
    // Clients
    clients: {
      title: 'Client Management',
      addClient: 'Add Client',
      clientCode: 'Client Code',
      companyName: 'Company Name',
      contactPerson: 'Contact Person',
      phone: 'Phone',
      email: 'Email',
      address: 'Address',
      city: 'City',
      zipCode: 'Zip Code',
      country: 'Country',
      paymentTerms: 'Payment Terms',
      creditLimit: 'Credit Limit',
      taxId: 'Tax ID',
      notes: 'Notes',
      activeProjects: 'Active Projects',
      totalProjects: 'Total Projects',
      lastOrder: 'Last Order',
    },
    // Suppliers
    suppliers: {
      title: 'Supplier Management',
      addSupplier: 'Add Supplier',
      supplierCode: 'Supplier Code',
      companyName: 'Company Name',
      contactPerson: 'Contact Person',
      phone: 'Phone',
      email: 'Email',
      address: 'Address',
      city: 'City',
      zipCode: 'Zip Code',
      country: 'Country',
      paymentTerms: 'Payment Terms',
      deliveryTerms: 'Delivery Terms',
      leadTime: 'Lead Time',
      rating: 'Rating',
      categories: 'Categories',
      certifications: 'Certifications',
      activeOrders: 'Active Orders',
      totalOrders: 'Total Orders',
      lastOrder: 'Last Order',
    },
    // Reports
    reports: {
      title: 'Reports and Analytics',
      projectStatus: 'Project Status',
      timelineReport: 'Timeline Report',
      budgetAnalysis: 'Budget Analysis',
      supplierPerformance: 'Supplier Performance',
      productionReport: 'Production Report',
      deliveryReport: 'Delivery Report',
      generateReport: 'Generate Report',
      exportPdf: 'Export PDF',
      exportExcel: 'Export Excel',
      dateRange: 'Date Range',
      from: 'From',
      to: 'To',
      includeCharts: 'Include Charts',
      summary: 'Summary',
      detailed: 'Detailed',
    },
    // Settings
    settings: {
      title: 'Settings',
      general: 'General',
      users: 'Users',
      roles: 'Roles & Permissions',
      notifications: 'Notifications',
      backup: 'Backup',
      system: 'System',
      language: 'Language',
      timezone: 'Timezone',
      dateFormat: 'Date Format',
      currency: 'Currency',
      companyInfo: 'Company Information',
      logo: 'Logo',
      theme: 'Theme',
      dark: 'Dark',
      light: 'Light',
      auto: 'Auto',
    },
    // User Management
    users: {
      title: 'User Management',
      addUser: 'Add User',
      username: 'Username',
      fullName: 'Full Name',
      role: 'Role',
      department: 'Department',
      active: 'Active',
      inactive: 'Inactive',
      lastLogin: 'Last Login',
      permissions: 'Permissions',
      projectManager: 'Project Manager',
      buyer: 'Buyer',
      productionManager: 'Production Manager',
      logistics: 'Logistics',
      admin: 'Administrator',
      readonly: 'Read Only',
    },
    // File Management
    files: {
      upload: 'Upload',
      download: 'Download',
      preview: 'Preview',
      fileName: 'File Name',
      fileSize: 'File Size',
      uploadDate: 'Upload Date',
      fileType: 'File Type',
      maxSize: 'Max Size',
      allowedFormats: 'Allowed Formats',
      dragDrop: 'Drag and drop or click to select files',
    },
    // Common
    common: {
      save: 'Save',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      add: 'Add',
      search: 'Search',
      filter: 'Filter',
      export: 'Export',
      import: 'Import',
      yes: 'Yes',
      no: 'No',
      confirm: 'Confirm',
      loading: 'Loading...',
      error: 'Error',
      success: 'Success',
      warning: 'Warning',
      info: 'Information',
      required: 'Required',
      optional: 'Optional',
      actions: 'Actions',
      details: 'Details',
      close: 'Close',
      open: 'Open',
      next: 'Next',
      previous: 'Previous',
      finish: 'Finish',
      validate: 'Validate',
      reject: 'Reject',
      approve: 'Approve',
      pending: 'Pending',
      archived: 'Archived',
      draft: 'Draft',
      published: 'Published',
      created: 'Created',
      updated: 'Updated',
      deleted: 'Deleted',
    },
  },
};

// Create context
const LanguageContext = createContext();

// Provider component
export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    // Get saved language from localStorage or default to French
    const savedLanguage = localStorage.getItem('appLanguage');
    return savedLanguage || 'fr';
  });

  // Save language preference when it changes
  useEffect(() => {
    localStorage.setItem('appLanguage', language);
    // Set document language attribute
    document.documentElement.lang = language;
  }, [language]);

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'fr' ? 'en' : 'fr');
  };

  const t = (key) => {
    const keys = key.split('.');
    let value = translations[language];
    
    for (const k of keys) {
      if (value && value[k]) {
        value = value[k];
      } else {
        // Return the key if translation not found
        console.warn(`Translation missing for key: ${key} in language: ${language}`);
        return key;
      }
    }
    
    return value;
  };

  // Format date based on language
  const formatDate = (date, format = 'short') => {
    const options = format === 'short' 
      ? { day: '2-digit', month: '2-digit', year: 'numeric' }
      : format === 'long'
      ? { day: 'numeric', month: 'long', year: 'numeric' }
      : { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' };
      
    return new Date(date).toLocaleDateString(
      language === 'fr' ? 'fr-FR' : 'en-US',
      options
    );
  };

  // Format currency based on language
  const formatCurrency = (amount, currency = 'EUR') => {
    return new Intl.NumberFormat(
      language === 'fr' ? 'fr-FR' : 'en-US',
      {
        style: 'currency',
        currency: currency
      }
    ).format(amount);
  };

  // Format number based on language
  const formatNumber = (number, decimals = 0) => {
    return new Intl.NumberFormat(
      language === 'fr' ? 'fr-FR' : 'en-US',
      {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      }
    ).format(number);
  };

  return (
    <LanguageContext.Provider value={{ 
      language, 
      setLanguage, 
      toggleLanguage, 
      t,
      formatDate,
      formatCurrency,
      formatNumber
    }}>
      {children}
    </LanguageContext.Provider>
  );
};

// Hook to use language context
export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

export default LanguageContext;