package com.example.stage_backend.service;

import com.example.stage_backend.dto.*;
import com.example.stage_backend.exception.RessourceNotFoundException;
import com.example.stage_backend.model.*;
import com.example.stage_backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Propagation;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ProjetService {

    @Autowired
    private ProjetRepository projetRepository;

    @Autowired
    private ClientRepository clientRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JalonRepository jalonRepository;

    @Autowired(required = false)  // Make optional to avoid circular dependency
    private HistoriqueProjetService historiqueService;

    @Autowired(required = false)  // Make optional
    private NotificationService notificationService;

    @Transactional(propagation = Propagation.REQUIRED, isolation = Isolation.READ_COMMITTED, rollbackFor = Exception.class)
    public ProjetDto createProjet(CreateProjetDto dto, String userEmail) {
        System.out.println("=== SERVICE: Starting project creation ===");
        System.out.println("Reference: " + dto.getReferenceProjet());
        System.out.println("Nom: " + dto.getNomProjet());
        System.out.println("Client ID: " + dto.getClientId());
        System.out.println("User email: " + userEmail);

        try {
            // Validate input
            if (dto.getReferenceProjet() == null || dto.getReferenceProjet().trim().isEmpty()) {
                throw new IllegalArgumentException("Reference projet cannot be null or empty");
            }
            if (dto.getNomProjet() == null || dto.getNomProjet().trim().isEmpty()) {
                throw new IllegalArgumentException("Nom projet cannot be null or empty");
            }
            if (dto.getClientId() == null) {
                throw new IllegalArgumentException("Client ID cannot be null");
            }

            // Check if reference exists
            boolean exists = projetRepository.existsByReferenceProjet(dto.getReferenceProjet());
            System.out.println("Reference exists: " + exists);
            if (exists) {
                throw new RuntimeException("Un projet avec cette référence existe déjà: " + dto.getReferenceProjet());
            }

            // Get client
            System.out.println("Looking for client with ID: " + dto.getClientId());
            Client client = clientRepository.findById(dto.getClientId())
                    .orElseThrow(() -> {
                        System.err.println("Client not found with ID: " + dto.getClientId());
                        return new RessourceNotFoundException("Client non trouvé avec ID: " + dto.getClientId());
                    });
            System.out.println("Found client: " + client.getNom());

            // Get chef de projet if specified
            User chefProjet = null;
            if (dto.getChefProjetId() != null) {
                System.out.println("Looking for chef de projet with ID: " + dto.getChefProjetId());
                chefProjet = userRepository.findById(dto.getChefProjetId()).orElse(null);
                if (chefProjet != null) {
                    System.out.println("Found chef de projet: " + chefProjet.getUsername());
                } else {
                    System.out.println("Chef de projet not found, continuing without");
                }
            }

            // Create project
            System.out.println("Creating new Projet entity...");
            Projet projet = new Projet();
            projet.setReferenceProjet(dto.getReferenceProjet().trim());
            projet.setNomProjet(dto.getNomProjet().trim());
            projet.setClient(client);
            projet.setChefProjet(chefProjet);
            projet.setDescription(dto.getDescription());
            projet.setDateDebutPrevue(dto.getDateDebutPrevue());
            projet.setDateFinPrevue(dto.getDateFinPrevue());
            projet.setStatut(StatutProjet.NOUVEAU);

            // Initialize collections if null
            if (projet.getJalons() == null) {
                projet.setJalons(new ArrayList<>());
            }
            if (projet.getNomenclatures() == null) {
                projet.setNomenclatures(new ArrayList<>());
            }
            if (projet.getBonsCommande() == null) {
                projet.setBonsCommande(new ArrayList<>());
            }
            if (projet.getDocuments() == null) {
                projet.setDocuments(new ArrayList<>());
            }
            if (projet.getHistorique() == null) {
                projet.setHistorique(new ArrayList<>());
            }

            System.out.println("Saving project to database...");
            projet = projetRepository.save(projet);
            projetRepository.flush(); // Force immediate database write

            System.out.println("Project saved with ID: " + projet.getId());
            System.out.println("Project reference: " + projet.getReferenceProjet());

            // Create default jalons
            System.out.println("Creating default jalons...");
            createJalonsDefaut(projet);

            // Add to history (wrapped in try-catch to not fail main operation)
            try {
                System.out.println("Adding to history...");
                if (historiqueService != null) {
                    User currentUser = userRepository.findByEmail(userEmail).orElse(null);
                    if (currentUser != null) {
                        historiqueService.ajouterHistorique(projet, TypeAction.CREATION,
                                "Création du projet " + projet.getReferenceProjet(),
                                currentUser, null, null);
                    }
                }
            } catch (Exception e) {
                System.err.println("Warning: Could not add history: " + e.getMessage());
                // Don't fail the whole operation
            }

            // Send notification (wrapped in try-catch)
            try {
                if (chefProjet != null && notificationService != null) {
                    System.out.println("Sending notification to chef de projet...");
                    notificationService.creerNotification(chefProjet,
                            "Nouveau projet assigné",
                            "Vous avez été assigné comme chef de projet pour : " + projet.getNomProjet(),
                            TypeNotification.NOUVEAU_PROJET, projet);
                }
            } catch (Exception e) {
                System.err.println("Warning: Could not send notification: " + e.getMessage());
                // Don't fail the whole operation
            }

            // Verify the project was actually saved
            Projet savedProjet = projetRepository.findById(projet.getId())
                    .orElseThrow(() -> new RuntimeException("Failed to retrieve saved project"));

            System.out.println("Converting to DTO...");
            ProjetDto result = convertToDto(savedProjet);
            System.out.println("=== SERVICE: Project creation complete! ===");
            System.out.println("Returning project with ID: " + result.getId());

            return result;

        } catch (Exception e) {
            System.err.println("=== SERVICE ERROR: Failed to create project ===");
            System.err.println("Error type: " + e.getClass().getName());
            System.err.println("Error message: " + e.getMessage());
            e.printStackTrace();
            throw e; // Re-throw to trigger transaction rollback
        }
    }

    @Transactional
    private void createJalonsDefaut(Projet projet) {
        System.out.println("Creating default jalons for project ID: " + projet.getId());

        TypeJalon[] types = TypeJalon.values();
        String[] noms = {
                "Saisie de la commande",
                "Saisie de la nomenclature",
                "Saisie des bons de commande",
                "Réception des articles",
                "Plans des articles",
                "Production",
                "Expédition"
        };

        for (int i = 0; i < types.length && i < noms.length; i++) {
            Jalon jalon = new Jalon();
            jalon.setProjet(projet);
            jalon.setType(types[i]);
            jalon.setNom(noms[i]);
            jalon.setOrdre(i + 1);
            jalon.setStatut(i == 0 ? StatutJalon.EN_COURS : StatutJalon.NON_DEMARRE);

            Jalon savedJalon = jalonRepository.save(jalon);
            System.out.println("Created jalon: " + savedJalon.getNom() + " with ID: " + savedJalon.getId());
        }

        jalonRepository.flush(); // Force immediate save
        System.out.println("All jalons created successfully");
    }

    @Transactional(readOnly = true)
    public ProjetDto getProjet(Long id) {
        Projet projet = projetRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Projet non trouvé avec ID: " + id));
        return convertToDto(projet);
    }

    @Transactional(readOnly = true)
    public List<ProjetDto> getAllProjets() {
        List<Projet> projets = projetRepository.findAll();
        System.out.println("Found " + projets.size() + " projects in database");
        return projets.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ProjetDto> getProjetsByClient(Long clientId) {
        return projetRepository.findByClientId(clientId).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ProjetDto> getProjetsByChefProjet(Long chefProjetId) {
        return projetRepository.findByChefProjetId(chefProjetId).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<ProjetDto> getProjetsByStatut(StatutProjet statut) {
        return projetRepository.findByStatut(statut).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Transactional(propagation = Propagation.REQUIRED, rollbackFor = Exception.class)
    public ProjetDto updateProjet(Long id, ProjetDto dto, String userEmail) {
        System.out.println("Updating project with ID: " + id);

        Projet projet = projetRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Projet non trouvé avec ID: " + id));

        // Store old values for history
        String ancienneValeur = "Statut: " + projet.getStatut();

        // Update fields
        if (dto.getNomProjet() != null && !dto.getNomProjet().trim().isEmpty()) {
            projet.setNomProjet(dto.getNomProjet().trim());
        }
        if (dto.getDescription() != null) {
            projet.setDescription(dto.getDescription());
        }
        if (dto.getStatut() != null && !dto.getStatut().equals(projet.getStatut())) {
            projet.setStatut(dto.getStatut());
        }
        if (dto.getDateDebutPrevue() != null) {
            projet.setDateDebutPrevue(dto.getDateDebutPrevue());
        }
        if (dto.getDateFinPrevue() != null) {
            projet.setDateFinPrevue(dto.getDateFinPrevue());
        }
        if (dto.getChefProjetId() != null) {
            User chefProjet = userRepository.findById(dto.getChefProjetId())
                    .orElseThrow(() -> new RessourceNotFoundException("Chef de projet non trouvé"));
            projet.setChefProjet(chefProjet);
        }

        projet = projetRepository.save(projet);
        projetRepository.flush();

        // Add to history
        try {
            if (historiqueService != null) {
                User currentUser = userRepository.findByEmail(userEmail).orElse(null);
                if (currentUser != null) {
                    String nouvelleValeur = "Statut: " + projet.getStatut();
                    historiqueService.ajouterHistorique(projet, TypeAction.MODIFICATION,
                            "Modification du projet", currentUser, ancienneValeur, nouvelleValeur);
                }
            }
        } catch (Exception e) {
            System.err.println("Warning: Could not add history: " + e.getMessage());
        }

        return convertToDto(projet);
    }

    @Transactional(propagation = Propagation.REQUIRED)
    public void deleteProjet(Long id) {
        if (!projetRepository.existsById(id)) {
            throw new RessourceNotFoundException("Projet non trouvé avec ID: " + id);
        }
        projetRepository.deleteById(id);
        projetRepository.flush();
    }

    @Transactional(readOnly = true)
    public List<ProjetDto> getProjetsEnRetard() {
        LocalDateTime now = LocalDateTime.now();
        return projetRepository.findProjetsEnRetard(now).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public ProjetDto convertToDto(Projet projet) {
        ProjetDto dto = new ProjetDto();
        dto.setId(projet.getId());
        dto.setReferenceProjet(projet.getReferenceProjet());
        dto.setNomProjet(projet.getNomProjet());
        dto.setClientId(projet.getClient().getId());
        dto.setClientNom(projet.getClient().getNom());

        if (projet.getChefProjet() != null) {
            dto.setChefProjetId(projet.getChefProjet().getId());
            String chefNom = "";
            if (projet.getChefProjet().getFirstname() != null) {
                chefNom += projet.getChefProjet().getFirstname();
            }
            if (projet.getChefProjet().getLastname() != null) {
                chefNom += " " + projet.getChefProjet().getLastname();
            }
            dto.setChefProjetNom(chefNom.trim());
        }

        dto.setStatut(projet.getStatut());
        dto.setDescription(projet.getDescription());
        dto.setDateCreation(projet.getDateCreation());
        dto.setDateDebutPrevue(projet.getDateDebutPrevue());
        dto.setDateFinPrevue(projet.getDateFinPrevue());
        dto.setDateFinReelle(projet.getDateFinReelle());

        // Calculate progression
        try {
            List<Jalon> jalons = jalonRepository.findByProjetIdOrderByOrdreAsc(projet.getId());
            if (!jalons.isEmpty()) {
                long jalonsTermines = jalons.stream()
                        .filter(j -> j.getStatut() == StatutJalon.VALIDE || j.getStatut() == StatutJalon.TERMINE)
                        .count();
                dto.setProgressionPourcentage((int) ((jalonsTermines * 100) / jalons.size()));
            } else {
                dto.setProgressionPourcentage(0);
            }
        } catch (Exception e) {
            System.err.println("Could not calculate progression: " + e.getMessage());
            dto.setProgressionPourcentage(0);
        }

        // Safe collection size retrieval
        dto.setNombreDocuments(projet.getDocuments() != null ? projet.getDocuments().size() : 0);
        dto.setNombreBonsCommande(projet.getBonsCommande() != null ? projet.getBonsCommande().size() : 0);

        return dto;
    }


    public List<ProjetDto> getProjetsByUserRole(User user) {
        switch(user.getRole()) {
            case ROLE_ADMIN:
                return getAllProjets();
            case ROLE_CHEF_PROJET:
                return getProjetsByChefProjet(user.getId());
            case ROLE_ACHETEUR:
                // Return projects with active purchase orders
                return getProjetsWithActivePurchaseOrders();
            case ROLE_RESPONSABLE_PRODUCTION:
                // Return projects in production phase
                return getProjetsInProduction();
            case ROLE_LOGISTIQUE:
                // Return projects ready for shipping
                return getProjetsReadyForShipping();
            case ROLE_EMPLOYEE:
                // Return only projects where employee is involved
                return getProjetsWhereUserInvolved(user.getId());
            default:
                return new ArrayList<>();
        }
    }

    public List<ProjetDto> getProjetsWhereUserInvolved(Long userId) {
        // Implement later - would need a project_members table
        return new ArrayList<>();
    }

    public List<ProjetDto> getProjetsWithActivePurchaseOrders() {
        // Temporary implementation - returns empty list
        return new ArrayList<>();
    }

    public List<ProjetDto> getProjetsInProduction() {
        // Temporary implementation - returns empty list
        return new ArrayList<>();
    }

    public List<ProjetDto> getProjetsReadyForShipping() {
        // Temporary implementation - returns empty list
        return new ArrayList<>();
    }

}