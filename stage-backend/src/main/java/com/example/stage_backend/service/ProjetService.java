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
import java.util.*;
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

    @Autowired(required = false)
    private HistoriqueProjetService historiqueService;

    @Autowired(required = false)
    private NotificationService notificationService;

    // NEW: Get projects by user assignment (for all users except ROLE_EMPLOYEE)
    @Transactional(readOnly = true)
    public List<ProjetDto> getProjectsByUserAssignment(User user) {
        System.out.println("=== Getting projects for user assignment ===");
        System.out.println("User: " + user.getEmail() + " (ID: " + user.getId() + ")");
        System.out.println("Role: " + user.getRole());

        // Admin and Chef de Projet see all projects
        if (user.getRole() == Role.ROLE_ADMIN || user.getRole() == Role.ROLE_CHEF_PROJET) {
            System.out.println("User is Admin/Chef Projet - returning all projects");
            return getAllProjets();
        }

        // ROLE_EMPLOYEE sees no projects
        if (user.getRole() == Role.ROLE_EMPLOYEE) {
            System.out.println("User is Employee - returning empty list");
            return new ArrayList<>();
        }

        // Other users (ACHETEUR, LOGISTIQUE, RESPONSABLE_PRODUCTION) see only projects where they are assigned to milestones
        List<Jalon> userJalons = jalonRepository.findByAssignedUserId(user.getId());
        System.out.println("Found " + userJalons.size() + " milestones assigned to user");

        Set<Long> projectIds = userJalons.stream()
                .map(jalon -> jalon.getProjet().getId())
                .collect(Collectors.toSet());

        System.out.println("User is assigned to " + projectIds.size() + " projects");

        List<Projet> userProjects = projetRepository.findByIdIn(new ArrayList<>(projectIds));
        List<ProjetDto> result = userProjects.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());

        System.out.println("Returning " + result.size() + " projects for user");
        return result;
    }

    // UPDATED: Enhanced getProjetsByUserRole to use assignment-based filtering
    @Transactional(readOnly = true)
    public List<ProjetDto> getProjetsByUserRole(User user) {
        System.out.println("Getting projects for user: " + user.getEmail() + " with role: " + user.getRole());

        // Use assignment-based filtering for all roles except Admin/Chef Projet
        if (user.getRole() == Role.ROLE_ADMIN || user.getRole() == Role.ROLE_CHEF_PROJET) {
            // Admins and Chef de Projet see all projects
            return getAllProjets();
        }

        // For other roles, use assignment-based filtering
        return getProjectsByUserAssignment(user);
    }

    // NEW: Get accessible projects for dashboard (used by DashboardService)
    @Transactional(readOnly = true)
    public List<ProjetDto> getAccessibleProjectsForUser(User user) {
        return getProjectsByUserAssignment(user);
    }

    // NEW: Get recent projects for user (limit to 5)
    @Transactional(readOnly = true)
    public List<ProjetDto> getRecentProjectsForUser(User user, int limit) {
        List<ProjetDto> allProjects = getProjectsByUserAssignment(user);
        return allProjects.stream()
                .sorted((p1, p2) -> {
                    if (p1.getDateCreation() == null && p2.getDateCreation() == null) return 0;
                    if (p1.getDateCreation() == null) return 1;
                    if (p2.getDateCreation() == null) return -1;
                    return p2.getDateCreation().compareTo(p1.getDateCreation());
                })
                .limit(limit)
                .collect(Collectors.toList());
    }

    // NEW: Get milestones to validate for user
    @Transactional(readOnly = true)
    public List<JalonDto> getJalonsAValiderForUser(User user) {
        // For Admin and Chef Projet, return all milestones in validation
        if (user.getRole() == Role.ROLE_ADMIN || user.getRole() == Role.ROLE_CHEF_PROJET) {
            return jalonRepository.findByStatut(StatutJalon.EN_VALIDATION).stream()
                    .map(this::convertJalonToDto)
                    .collect(Collectors.toList());
        }

        // For other users, return only their assigned milestones that are in validation
        return jalonRepository.findByAssignedUserIdAndStatut(user.getId(), StatutJalon.EN_VALIDATION).stream()
                .map(this::convertJalonToDto)
                .collect(Collectors.toList());
    }

    // UPDATED: Enhanced canUserAccessProject to be more permissive for assigned users
    @Transactional(readOnly = true)
    public boolean canUserAccessProject(Long projetId, User user) {
        System.out.println("Checking access for user " + user.getEmail() + " to project " + projetId);

        // Admins and Chef de Projet can always access
        if (user.getRole() == Role.ROLE_ADMIN || user.getRole() == Role.ROLE_CHEF_PROJET) {
            System.out.println("Access granted: Admin/Chef Projet");
            return true;
        }

        // ROLE_EMPLOYEE cannot access any projects
        if (user.getRole() == Role.ROLE_EMPLOYEE) {
            System.out.println("Access denied: Employee role");
            return false;
        }

        Projet projet = projetRepository.findById(projetId).orElse(null);
        if (projet == null) {
            System.out.println("Access denied: Project not found");
            return false;
        }

        // NEW: Users can access projects where they are assigned to any milestone
        boolean isAssignedToProject = jalonRepository.existsByProjetIdAndAssignedUserId(projetId, user.getId());
        if (isAssignedToProject) {
            System.out.println("Access granted: User is assigned to project milestones");
            return true;
        }

        System.out.println("Access denied: User not assigned to project");
        return false;
    }

    // NEW: Create project with User entity
    @Transactional(propagation = Propagation.REQUIRED, isolation = Isolation.READ_COMMITTED, rollbackFor = Exception.class)
    public ProjetDto createProjetWithUser(CreateProjetDto dto, User currentUser) {
        System.out.println("=== SERVICE: Starting project creation ===");
        System.out.println("Reference: " + dto.getReferenceProjet());
        System.out.println("Nom: " + dto.getNomProjet());
        System.out.println("Client ID: " + dto.getClientId());
        System.out.println("Current User: " + currentUser.getEmail() + " (ID: " + currentUser.getId() + ")");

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

            // NEW: Assign milestones if provided in DTO
            if (dto.getMilestoneAssignments() != null && !dto.getMilestoneAssignments().isEmpty()) {
                System.out.println("Assigning milestones during project creation...");
                assignMilestonesWithUser(projet.getId(), dto.getMilestoneAssignments(), currentUser);
            }

            // Add to history
            try {
                System.out.println("Adding to history...");
                if (historiqueService != null) {
                    historiqueService.ajouterHistorique(projet, TypeAction.CREATION,
                            "Création du projet " + projet.getReferenceProjet(),
                            currentUser, null, null);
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

    // ORIGINAL: Keep the original method for backward compatibility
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

            // NEW: Assign milestones if provided in DTO
            if (dto.getMilestoneAssignments() != null && !dto.getMilestoneAssignments().isEmpty()) {
                System.out.println("Assigning milestones during project creation...");
                assignMilestones(projet.getId(), dto.getMilestoneAssignments(), userEmail);
            }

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

    // NEW: Assign milestones with User entity
    @Transactional
    public void assignMilestonesWithUser(Long projetId, List<MilestoneAssignmentDto> assignments, User currentUser) {
        Projet projet = projetRepository.findById(projetId)
                .orElseThrow(() -> new RessourceNotFoundException("Projet non trouvé"));

        System.out.println("=== BACKEND: assignMilestonesWithUser ===");
        System.out.println("Project ID: " + projetId);
        System.out.println("Current User: " + currentUser.getEmail() + " (ID: " + currentUser.getId() + ")");
        System.out.println("Number of assignments: " + assignments.size());

        for (MilestoneAssignmentDto assignment : assignments) {
            System.out.println("Processing assignment: " + assignment.getMilestoneType());
            System.out.println("Looking for user ID: " + assignment.getAssignedUserId());

            // Find the assigned user
            User assignedUser = userRepository.findById(assignment.getAssignedUserId())
                    .orElseThrow(() -> {
                        System.err.println("❌ USER NOT FOUND: " + assignment.getAssignedUserId());
                        // List all users for debugging
                        List<User> allUsers = userRepository.findAll();
                        System.out.println("All users in database:");
                        allUsers.forEach(u -> System.out.println(" - " + u.getEmail() + " (ID: " + u.getId() + ")"));
                        return new RessourceNotFoundException("Utilisateur non trouvé avec ID: " + assignment.getAssignedUserId());
                    });

            System.out.println("✅ Found user: " + assignedUser.getEmail() + " (Role: " + assignedUser.getRole() + ")");

            // Find the milestone
            Jalon jalon = jalonRepository.findByProjetIdAndType(projetId, assignment.getMilestoneType())
                    .orElseThrow(() -> new RessourceNotFoundException("Jalon non trouvé pour le type: " + assignment.getMilestoneType()));

            assignJalonToUser(jalon, assignedUser, assignment.getDueDate(), currentUser);
        }

        System.out.println("=== BACKEND: All milestones assigned successfully ===");
    }

    // ORIGINAL: Keep the original method for backward compatibility
    @Transactional
    public void assignMilestones(Long projetId, List<MilestoneAssignmentDto> assignments, String userEmail) {
        Projet projet = projetRepository.findById(projetId)
                .orElseThrow(() -> new RessourceNotFoundException("Projet non trouvé"));

        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RessourceNotFoundException("Utilisateur non trouvé"));

        System.out.println("=== BACKEND DEBUG: assignMilestones ===");
        System.out.println("Project ID: " + projetId);
        System.out.println("Current user: " + userEmail);
        System.out.println("Number of assignments: " + assignments.size());

        for (MilestoneAssignmentDto assignment : assignments) {
            System.out.println("Processing assignment: " + assignment.getMilestoneType());
            System.out.println("Looking for user ID: " + assignment.getAssignedUserId());

            // ADD DEBUGGING HERE
            Optional<User> userOpt = userRepository.findById(assignment.getAssignedUserId());
            System.out.println("User found: " + userOpt.isPresent());
            if (userOpt.isPresent()) {
                System.out.println("User details: " + userOpt.get().getEmail() + " - " + userOpt.get().getRole());
            } else {
                System.out.println("❌ USER NOT FOUND IN DATABASE: " + assignment.getAssignedUserId());
                // List all user IDs for debugging
                List<User> allUsers = userRepository.findAll();
                List<Long> allUserIds = allUsers.stream().map(User::getId).collect(Collectors.toList());
                System.out.println("All user IDs in database: " + allUserIds);
            }

            Jalon jalon = jalonRepository.findByProjetIdAndType(projetId, assignment.getMilestoneType())
                    .orElseThrow(() -> new RessourceNotFoundException("Jalon non trouvé pour le type: " + assignment.getMilestoneType()));

            assignJalonToUser(jalon, assignment.getAssignedUserId(), assignment.getDueDate(), currentUser);
        }

        System.out.println("=== BACKEND DEBUG END ===");
    }

    // NEW: Assign a specific user to a milestone with User entity
    @Transactional
    public JalonDto assignJalonToUserWithUser(Long jalonId, AssignMilestoneDto assignmentDto, User currentUser) {
        Jalon jalon = jalonRepository.findById(jalonId)
                .orElseThrow(() -> new RessourceNotFoundException("Jalon non trouvé"));

        User assignedUser = userRepository.findById(assignmentDto.getAssignedUserId())
                .orElseThrow(() -> new RessourceNotFoundException("Utilisateur assigné non trouvé"));

        return assignJalonToUser(jalon, assignedUser, assignmentDto.getDueDate(), currentUser);
    }

    // ORIGINAL: Keep the original method for backward compatibility
    @Transactional
    public JalonDto assignJalon(Long jalonId, AssignMilestoneDto assignmentDto, String userEmail) {
        Jalon jalon = jalonRepository.findById(jalonId)
                .orElseThrow(() -> new RessourceNotFoundException("Jalon non trouvé"));

        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RessourceNotFoundException("Utilisateur non trouvé"));

        return assignJalonToUser(jalon, assignmentDto.getAssignedUserId(), assignmentDto.getDueDate(), currentUser);
    }

    // UPDATED: Core assignment logic with User entities
    private JalonDto assignJalonToUser(Jalon jalon, User assignedUser, LocalDateTime dueDate, User currentUser) {
        System.out.println("Assigning jalon " + jalon.getNom() + " to user: " + assignedUser.getEmail());

        // Verify user has appropriate role for this milestone
        if (!isUserSuitableForMilestone(assignedUser, jalon.getType())) {
            String errorMsg = String.format(
                    "L'utilisateur %s (%s) n'a pas le rôle approprié pour le jalon %s. Rôle requis: %s",
                    assignedUser.getEmail(), assignedUser.getRole(), jalon.getType(), getRequiredRoleForMilestone(jalon.getType())
            );
            System.err.println(errorMsg);
            throw new RuntimeException(errorMsg);
        }

        jalon.setAssignedUser(assignedUser);
        jalon.setAssignedDate(LocalDateTime.now());
        jalon.setDueDate(dueDate);

        Jalon savedJalon = jalonRepository.save(jalon);
        jalonRepository.flush();

        System.out.println("Jalon assigned successfully to user: " + assignedUser.getEmail());

        // Add to history
        try {
            if (historiqueService != null) {
                historiqueService.ajouterHistorique(jalon.getProjet(), TypeAction.ASSIGNATION,
                        "Assignation du jalon " + jalon.getNom() + " à " + assignedUser.getFirstname() + " " + assignedUser.getLastname(),
                        currentUser, null, null);
            }
        } catch (Exception e) {
            System.err.println("Warning: Could not add assignment history: " + e.getMessage());
        }

        // Send notification to assigned user
        try {
            if (notificationService != null) {
                notificationService.creerNotification(assignedUser,
                        "Nouveau jalon assigné",
                        "Vous avez été assigné au jalon: " + jalon.getNom() + " pour le projet: " + jalon.getProjet().getNomProjet() +
                                (dueDate != null ? ". Date limite: " + dueDate.toLocalDate() : ""),
                        TypeNotification.JALON_ASSIGNE, jalon.getProjet());
            }
        } catch (Exception e) {
            System.err.println("Warning: Could not send assignment notification: " + e.getMessage());
        }

        return convertJalonToDto(savedJalon);
    }

    // ORIGINAL: Keep the original method for backward compatibility
    private JalonDto assignJalonToUser(Jalon jalon, Long assignedUserId, LocalDateTime dueDate, User currentUser) {
        User assignedUser = userRepository.findById(assignedUserId)
                .orElseThrow(() -> new RessourceNotFoundException("Utilisateur assigné non trouvé"));

        System.out.println("Assigning jalon " + jalon.getNom() + " to user: " + assignedUser.getEmail());

        // Verify user has appropriate role for this milestone
        if (!isUserSuitableForMilestone(assignedUser, jalon.getType())) {
            String errorMsg = String.format(
                    "L'utilisateur %s (%s) n'a pas le rôle approprié pour le jalon %s. Rôle requis: %s",
                    assignedUser.getEmail(), assignedUser.getRole(), jalon.getType(), getRequiredRoleForMilestone(jalon.getType())
            );
            System.err.println(errorMsg);
            throw new RuntimeException(errorMsg);
        }

        jalon.setAssignedUser(assignedUser);
        jalon.setAssignedDate(LocalDateTime.now());
        jalon.setDueDate(dueDate);

        Jalon savedJalon = jalonRepository.save(jalon);
        jalonRepository.flush();

        System.out.println("Jalon assigned successfully to user: " + assignedUser.getEmail());

        // Add to history
        try {
            if (historiqueService != null) {
                historiqueService.ajouterHistorique(jalon.getProjet(), TypeAction.ASSIGNATION,
                        "Assignation du jalon " + jalon.getNom() + " à " + assignedUser.getFirstname() + " " + assignedUser.getLastname(),
                        currentUser, null, null);
            }
        } catch (Exception e) {
            System.err.println("Warning: Could not add assignment history: " + e.getMessage());
        }

        // Send notification to assigned user
        try {
            if (notificationService != null) {
                notificationService.creerNotification(assignedUser,
                        "Nouveau jalon assigné",
                        "Vous avez été assigné au jalon: " + jalon.getNom() + " pour le projet: " + jalon.getProjet().getNomProjet() +
                                (dueDate != null ? ". Date limite: " + dueDate.toLocalDate() : ""),
                        TypeNotification.JALON_ASSIGNE, jalon.getProjet());
            }
        } catch (Exception e) {
            System.err.println("Warning: Could not send assignment notification: " + e.getMessage());
        }

        return convertJalonToDto(savedJalon);
    }

    // NEW: Update project with User entity
    @Transactional(propagation = Propagation.REQUIRED, rollbackFor = Exception.class)
    public ProjetDto updateProjetWithUser(Long id, ProjetDto dto, User currentUser) {
        System.out.println("Updating project with ID: " + id + " by user: " + currentUser.getEmail());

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
                String nouvelleValeur = "Statut: " + projet.getStatut();
                historiqueService.ajouterHistorique(projet, TypeAction.MODIFICATION,
                        "Modification du projet", currentUser, ancienneValeur, nouvelleValeur);
            }
        } catch (Exception e) {
            System.err.println("Warning: Could not add history: " + e.getMessage());
        }

        return convertToDto(projet);
    }

    // ORIGINAL: Keep the original method for backward compatibility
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

    // Helper methods
    private boolean isUserSuitableForMilestone(User user, TypeJalon milestoneType) {
        Role requiredRole = getRequiredRoleForMilestone(milestoneType);
        return requiredRole != null && user.getRole() == requiredRole;
    }

    private Role getRequiredRoleForMilestone(TypeJalon milestoneType) {
        Map<TypeJalon, Role> milestoneRoles = Map.of(
                TypeJalon.SAISIE_COMMANDE, Role.ROLE_CHEF_PROJET,
                TypeJalon.SAISIE_NOMENCLATURE, Role.ROLE_CHEF_PROJET,
                TypeJalon.SAISIE_BONS_COMMANDE, Role.ROLE_ACHETEUR,
                TypeJalon.RECEPTION_ARTICLES, Role.ROLE_LOGISTIQUE,
                TypeJalon.PLANS_ARTICLES, Role.ROLE_CHEF_PROJET,
                TypeJalon.PRODUCTION, Role.ROLE_RESPONSABLE_PRODUCTION,
                TypeJalon.EXPEDITION, Role.ROLE_LOGISTIQUE
        );

        return milestoneRoles.get(milestoneType);
    }

    private JalonDto convertJalonToDto(Jalon jalon) {
        JalonDto dto = new JalonDto();
        dto.setId(jalon.getId());
        dto.setProjetId(jalon.getProjet().getId());
        dto.setType(jalon.getType());
        dto.setNom(jalon.getNom());
        dto.setDescription(jalon.getDescription());
        dto.setOrdre(jalon.getOrdre());
        dto.setStatut(jalon.getStatut());
        dto.setDateDebut(jalon.getDateDebut());
        dto.setDateFin(jalon.getDateFin());
        dto.setDateValidation(jalon.getDateValidation());
        dto.setCommentaires(jalon.getCommentaires());

        // Assignment info
        if (jalon.getAssignedUser() != null) {
            dto.setAssignedUserId(jalon.getAssignedUser().getId());
            dto.setAssignedUserName(jalon.getAssignedUser().getFirstname() + " " + jalon.getAssignedUser().getLastname());
            dto.setAssignedDate(jalon.getAssignedDate());
            dto.setDueDate(jalon.getDueDate());
        }

        // Validation workflow info
        dto.setSoumisValidationDate(jalon.getSoumisValidationDate());
        dto.setValidationComment(jalon.getValidationComment());

        if (jalon.getSoumisPar() != null) {
            dto.setSoumisParNom(jalon.getSoumisPar().getFirstname() + " " + jalon.getSoumisPar().getLastname());
        }

        if (jalon.getValidePar() != null) {
            dto.setValideParNom(jalon.getValidePar().getFirstname() + " " + jalon.getValidePar().getLastname());
        }

        return dto;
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

    // UPDATED: Enhanced to include milestone assignment info
    public ProjetDto getProjetWithRoleBasedMilestones(Long id, User user) {
        Projet projet = projetRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Projet non trouvé avec ID: " + id));

        ProjetDto dto = convertToDto(projet);

        // Add detailed milestone info
        List<JalonDto> jalonDtos = jalonRepository.findByProjetIdOrderByOrdreAsc(id).stream()
                .map(this::convertJalonToDto)
                .collect(Collectors.toList());
        dto.setJalons(jalonDtos);

        return dto;
    }

    public MilestoneProgressDto getProjectMilestoneProgressForUser(Long projetId, User user) {
        // Check access first
        if (!canUserAccessProject(projetId, user)) {
            throw new RuntimeException("Access denied");
        }
        return getProjectMilestoneProgress(projetId);
    }

    public List<ProjetDto> getProjectsAtMilestoneForUser(TypeJalon milestone, StatutJalon status, User user) {
        // Filter projects based on user role and milestone
        List<ProjetDto> allProjects = getProjectsAtMilestone(milestone, status);

        // Filter by user access
        return allProjects.stream()
                .filter(projet -> canUserAccessProject(projet.getId(), user))
                .collect(Collectors.toList());
    }

    public Map<String, Object> getMilestoneStatisticsForUser(User user) {
        // Return basic statistics for now
        Map<String, Object> stats = new HashMap<>();

        List<ProjetDto> userProjects = getProjetsByUserRole(user);
        stats.put("totalProjects", userProjects.size());

        // Add more statistics as needed
        long totalMilestones = userProjects.stream()
                .mapToLong(p -> {
                    try {
                        List<Jalon> jalons = jalonRepository.findByProjetIdOrderByOrdreAsc(p.getId());
                        return jalons.size();
                    } catch (Exception e) {
                        return 0L;
                    }
                })
                .sum();
        stats.put("totalMilestones", totalMilestones);

        long completedMilestones = userProjects.stream()
                .mapToLong(p -> {
                    try {
                        List<Jalon> jalons = jalonRepository.findByProjetIdOrderByOrdreAsc(p.getId());
                        return jalons.stream()
                                .filter(j -> j.getStatut() == StatutJalon.VALIDE || j.getStatut() == StatutJalon.TERMINE)
                                .count();
                    } catch (Exception e) {
                        return 0L;
                    }
                })
                .sum();
        stats.put("completedMilestones", completedMilestones);

        return stats;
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

    // UPDATED: Enhanced DTO conversion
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

    private List<ProjetDto> getProjectsForChefProjet(User user) {
        List<Projet> projets = new ArrayList<>();

        // Projects they manage
        projets.addAll(projetRepository.findByChefProjetId(user.getId()));

        // Also include new projects that need assignment
        projets.addAll(projetRepository.findByStatut(StatutProjet.NOUVEAU));

        // Remove duplicates and convert to DTO
        return projets.stream()
                .distinct()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    private List<ProjetDto> getProjectsForRole(TypeJalon requiredMilestone) {
        List<Projet> allProjects = projetRepository.findAll();
        List<Projet> filteredProjects = new ArrayList<>();

        for (Projet projet : allProjects) {
            if (canRoleSeeProject(projet, requiredMilestone)) {
                filteredProjects.add(projet);
            }
        }

        System.out.println("Filtered " + filteredProjects.size() + " projects for milestone: " + requiredMilestone);
        return filteredProjects.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    private List<ProjetDto> getProjectsForLogistics() {
        List<Projet> allProjects = projetRepository.findAll();
        List<Projet> filteredProjects = new ArrayList<>();

        for (Projet projet : allProjects) {
            // Logistics can see projects at RECEPTION_ARTICLES or EXPEDITION stages
            if (canRoleSeeProject(projet, TypeJalon.RECEPTION_ARTICLES) ||
                    canRoleSeeProject(projet, TypeJalon.EXPEDITION)) {
                filteredProjects.add(projet);
            }
        }

        return filteredProjects.stream()
                .distinct()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    private boolean canRoleSeeProject(Projet projet, TypeJalon requiredMilestone) {
        // Get all jalons for this project
        List<Jalon> jalons = jalonRepository.findByProjetIdOrderByOrdreAsc(projet.getId());

        if (jalons.isEmpty()) {
            return false;
        }

        // Find the target milestone
        Jalon targetMilestone = jalons.stream()
                .filter(j -> j.getType() == requiredMilestone)
                .findFirst()
                .orElse(null);

        if (targetMilestone == null) {
            return false; // Project doesn't have this milestone
        }

        // Check the milestone order
        int targetOrder = targetMilestone.getOrdre();

        // For the role to see the project:
        // 1. All milestones BEFORE the target must be TERMINE or VALIDE
        boolean allPreviousCompleted = jalons.stream()
                .filter(j -> j.getOrdre() < targetOrder)
                .allMatch(j -> j.getStatut() == StatutJalon.TERMINE ||
                        j.getStatut() == StatutJalon.VALIDE);

        // 2. The target milestone should be ready to start (EN_COURS) or not yet completed
        boolean targetMilestoneActive = targetMilestone.getStatut() == StatutJalon.EN_COURS ||
                targetMilestone.getStatut() == StatutJalon.NON_DEMARRE;

        // Special case: if target milestone is NON_DEMARRE, check if it's ready to start
        if (targetMilestone.getStatut() == StatutJalon.NON_DEMARRE) {
            // Only show if all previous milestones are completed
            return allPreviousCompleted;
        }

        // If milestone is EN_COURS, show it to the relevant role
        if (targetMilestone.getStatut() == StatutJalon.EN_COURS) {
            return true;
        }

        // If milestone is TERMINE but not VALIDE, still show it (might need validation)
        if (targetMilestone.getStatut() == StatutJalon.TERMINE) {
            return true;
        }

        return false;
    }

    public List<ProjetDto> getProjetsWhereUserInvolved(Long userId) {
        // NEW: Get projects where user is assigned to milestones
        List<Jalon> userJalons = jalonRepository.findByAssignedUserId(userId);
        List<Projet> userProjects = userJalons.stream()
                .map(Jalon::getProjet)
                .distinct()
                .collect(Collectors.toList());

        return userProjects.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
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

    private List<ProjetDto> getProjectsForEmployee(User user) {
        // For now, employees don't see any projects unless specifically assigned
        // This could be enhanced with a project_members table
        return new ArrayList<>();
    }

    @Transactional(readOnly = true)
    public List<ProjetDto> getProjectsAtMilestone(TypeJalon milestoneType, StatutJalon status) {
        List<Projet> allProjects = projetRepository.findAll();
        List<Projet> filteredProjects = new ArrayList<>();

        for (Projet projet : allProjects) {
            Jalon jalon = jalonRepository.findByProjetIdAndType(projet.getId(), milestoneType)
                    .orElse(null);

            if (jalon != null && jalon.getStatut() == status) {
                filteredProjects.add(projet);
            }
        }

        return filteredProjects.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public MilestoneProgressDto getProjectMilestoneProgress(Long projetId) {
        Projet projet = projetRepository.findById(projetId)
                .orElseThrow(() -> new RessourceNotFoundException("Projet non trouvé"));

        List<Jalon> jalons = jalonRepository.findByProjetIdOrderByOrdreAsc(projetId);

        MilestoneProgressDto progress = new MilestoneProgressDto();
        progress.setProjetId(projetId);
        progress.setProjetNom(projet.getNomProjet());

        // Find current milestone
        Jalon currentMilestone = jalons.stream()
                .filter(j -> j.getStatut() == StatutJalon.EN_COURS)
                .findFirst()
                .orElse(null);

        if (currentMilestone != null) {
            progress.setCurrentMilestone(currentMilestone.getType());
            progress.setCurrentMilestoneName(currentMilestone.getNom());
            progress.setCurrentMilestoneOrder(currentMilestone.getOrdre());
        }

        // Calculate overall progress
        long completedMilestones = jalons.stream()
                .filter(j -> j.getStatut() == StatutJalon.TERMINE ||
                        j.getStatut() == StatutJalon.VALIDE)
                .count();

        progress.setTotalMilestones(jalons.size());
        progress.setCompletedMilestones((int) completedMilestones);
        progress.setProgressPercentage((int) ((completedMilestones * 100) / jalons.size()));

        // Check if project is blocked
        boolean hasBlockedMilestone = jalons.stream()
                .anyMatch(j -> j.getStatut() == StatutJalon.BLOQUE);
        progress.setBlocked(hasBlockedMilestone);

        return progress;
    }

    private TypeJalon getMilestoneForRole(Role role) {
        switch (role) {
            case ROLE_ACHETEUR:
                return TypeJalon.SAISIE_BONS_COMMANDE;
            case ROLE_RESPONSABLE_PRODUCTION:
                return TypeJalon.PRODUCTION;
            case ROLE_LOGISTIQUE:
                return TypeJalon.RECEPTION_ARTICLES; // Primary milestone for logistics
            default:
                return null;
        }
    }
}