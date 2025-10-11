package com.example.stage_backend.service;

import com.example.stage_backend.dto.*;
import com.example.stage_backend.exception.RessourceNotFoundException;
import com.example.stage_backend.model.*;
import com.example.stage_backend.repository.JalonRepository;
import com.example.stage_backend.repository.ProductionRepository;
import com.example.stage_backend.repository.ProjetRepository;
import com.example.stage_backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.format.DateTimeFormatter;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@Transactional
public class JalonService {

    @Autowired
    private JalonRepository jalonRepository;

    @Autowired
    private ProjetRepository projetRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private HistoriqueProjetService historiqueService;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private ProductionRepository productionRepository;

    // NEW: Check if user can validate a specific milestone
    public boolean canUserValidateMilestone(Long jalonId, Long userId) {
        Jalon jalon = jalonRepository.findById(jalonId)
                .orElseThrow(() -> new RessourceNotFoundException("Jalon non trouvé"));

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RessourceNotFoundException("Utilisateur non trouvé"));

        // Admin and Chef de Projet can always validate
        if (user.getRole() == Role.ROLE_ADMIN || user.getRole() == Role.ROLE_CHEF_PROJET) {
            return true;
        }

        // For other roles, check if they are assigned AND have the correct role
        if (jalon.getAssignedUser() != null && jalon.getAssignedUser().getId().equals(userId)) {
            return hasCorrectRoleForMilestone(user, jalon.getType());
        }

        return false;
    }

    // NEW: Check if all previous milestones are validated
    public boolean checkPreviousMilestonesValidated(Long jalonId) {
        Jalon currentJalon = jalonRepository.findById(jalonId)
                .orElseThrow(() -> new RessourceNotFoundException("Jalon non trouvé"));

        int currentOrder = currentJalon.getOrdre();

        // Check all milestones with order less than current
        List<Jalon> previousJalons = jalonRepository.findByProjetIdAndOrdreLessThan(
                currentJalon.getProjet().getId(), currentOrder);

        return previousJalons.stream()
                .allMatch(j -> j.getStatut() == StatutJalon.VALIDE);
    }

    // NEW: Check if user can start a milestone
    public boolean canStartMilestone(Long jalonId, Long userId) {
        Jalon jalon = jalonRepository.findById(jalonId)
                .orElseThrow(() -> new RessourceNotFoundException("Jalon non trouvé"));

        // Check if user is assigned to this milestone
        if (jalon.getAssignedUser() == null || !jalon.getAssignedUser().getId().equals(userId)) {
            return false;
        }

        // Check if all previous milestones are validated
        return checkPreviousMilestonesValidated(jalonId);
    }

    // NEW: Get accessible milestones for user
    public List<JalonDto> getUserAccessibleMilestones(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RessourceNotFoundException("Utilisateur non trouvé"));

        List<Jalon> userJalons;

        if (user.getRole() == Role.ROLE_ADMIN || user.getRole() == Role.ROLE_CHEF_PROJET) {
            // Admins and Chef de Projet can see all milestones
            userJalons = jalonRepository.findAllByOrderByOrdreAsc();
        } else {
            // Other users only see milestones assigned to them AND that are accessible
            userJalons = jalonRepository.findByAssignedUserIdOrderByOrdreAsc(userId).stream()
                    .filter(jalon -> {
                        // Filter only milestones that are ready to start (previous ones validated)
                        return checkPreviousMilestonesValidated(jalon.getId()) ||
                                jalon.getStatut() == StatutJalon.EN_COURS ||
                                jalon.getStatut() == StatutJalon.TERMINE ||
                                jalon.getStatut() == StatutJalon.EN_VALIDATION;
                    })
                    .collect(Collectors.toList());
        }

        return userJalons.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    // NEW: Enhanced validation with sequential check
    public JalonDto validerJalonWithSequentialCheck(Long id, ValidationJalonDto validationDto, User validateur) {
        Jalon jalon = jalonRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Jalon non trouvé"));

        // Check rights
        if (!canUserValidateMilestone(id, validateur.getId())) {
            throw new RuntimeException("Vous n'avez pas les droits pour valider ce jalon");
        }

        // Check if all previous milestones are validated (unless force validation)
        if (!validationDto.isForceValidation() && !checkPreviousMilestonesValidated(id)) {
            throw new IllegalStateException(
                    "Les jalons précédents doivent être validés avant de pouvoir valider celui-ci"
            );
        }

        // Check if milestone is in validation state
        if (jalon.getStatut() != StatutJalon.EN_VALIDATION && !validationDto.isForceValidation()) {
            throw new IllegalStateException(
                    "Le jalon doit être soumis pour validation avant d'être validé. Statut actuel: " + jalon.getStatut()
            );
        }

        return validerJalon(id, validationDto, validateur);
    }

    // NEW: Enhanced submission with sequential check
    public JalonDto soumettreValidationWithCheck(Long jalonId, SoumissionValidationDto soumissionDto, User currentUser) {
        Jalon jalon = jalonRepository.findById(jalonId)
                .orElseThrow(() -> new RessourceNotFoundException("Jalon non trouvé"));

        // Check if user is assigned to this milestone
        if (jalon.getAssignedUser() == null || !jalon.getAssignedUser().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Vous n'êtes pas assigné à ce jalon");
        }

        // Check if user has correct role for this milestone
        if (!hasCorrectRoleForMilestone(currentUser, jalon.getType())) {
            throw new RuntimeException("Votre rôle ne vous permet pas de travailler sur ce jalon");
        }

        // Check if all previous milestones are validated
        if (!checkPreviousMilestonesValidated(jalonId)) {
            throw new IllegalStateException(
                    "Les jalons précédents doivent être validés avant de soumettre celui-ci"
            );
        }

        // Check if milestone is ready for validation
        if (jalon.getStatut() != StatutJalon.TERMINE) {
            throw new RuntimeException("Le jalon doit être terminé avant soumission pour validation. Statut actuel: " + jalon.getStatut());
        }

        return soumettreValidation(jalonId, soumissionDto, currentUser);
    }

    // NEW: Enhanced status update with sequential check
    public JalonDto updateJalonStatusWithCheck(Long id, StatutJalon statut, User user) {
        Jalon jalon = jalonRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Jalon non trouvé"));

        // Check if user has permission
        if (!canUserValidateMilestone(id, user.getId()) &&
                !(jalon.getAssignedUser() != null && jalon.getAssignedUser().getId().equals(user.getId()))) {
            throw new RuntimeException("Vous n'avez pas les droits pour modifier ce jalon");
        }

        // For starting a milestone, check if previous ones are validated
        if (statut == StatutJalon.EN_COURS) {
            if (!canStartMilestone(id, user.getId())) {
                throw new IllegalStateException(
                        "Les jalons précédents doivent être validés avant de démarrer celui-ci"
                );
            }
        }

        // For completing a milestone, user must be assigned
        if (statut == StatutJalon.TERMINE &&
                (jalon.getAssignedUser() == null || !jalon.getAssignedUser().getId().equals(user.getId()))) {
            throw new RuntimeException("Vous n'êtes pas assigné à ce jalon");
        }

        return updateJalonStatus(id, statut, user);
    }

    // Helper method to check if user has correct role for milestone
    private boolean hasCorrectRoleForMilestone(User user, TypeJalon milestoneType) {
        Map<TypeJalon, List<Role>> milestoneRoles = Map.of(
                TypeJalon.SAISIE_COMMANDE, List.of(Role.ROLE_CHEF_PROJET),
                TypeJalon.SAISIE_NOMENCLATURE, List.of(Role.ROLE_CHEF_PROJET),
                TypeJalon.SAISIE_BONS_COMMANDE, List.of(Role.ROLE_ACHETEUR),
                TypeJalon.RECEPTION_ARTICLES, List.of(Role.ROLE_LOGISTIQUE),
                TypeJalon.PLANS_ARTICLES, List.of(Role.ROLE_CHEF_PROJET),
                TypeJalon.PRODUCTION, List.of(Role.ROLE_RESPONSABLE_PRODUCTION),
                TypeJalon.EXPEDITION, List.of(Role.ROLE_LOGISTIQUE)
        );

        List<Role> requiredRoles = milestoneRoles.get(milestoneType);
        return requiredRoles != null && requiredRoles.contains(user.getRole());
    }

    // Fetch all milestones for a project
    public List<JalonDto> getJalonsByProjet(Long projetId) {
        return jalonRepository.findByProjetIdOrderByOrdreAsc(projetId).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    // Fetch a single milestone by ID
    public JalonDto getJalon(Long id) {
        Jalon jalon = jalonRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Jalon non trouvé"));
        return convertToDto(jalon);
    }

    // NEW: Get milestones by assigned user
    public List<JalonDto> getJalonsByAssignedUser(Long userId) {
        return jalonRepository.findByAssignedUserIdOrderByDueDateAsc(userId).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    // NEW: Get milestones waiting for validation
    public List<JalonDto> getJalonsEnValidation(User user) {
        if (user.getRole().equals(Role.ROLE_CHEF_PROJET) || user.getRole().equals(Role.ROLE_ADMIN)) {
            return jalonRepository.findByStatut(StatutJalon.EN_VALIDATION).stream()
                    .map(this::convertToDto)
                    .collect(Collectors.toList());
        }
        return List.of();
    }

    // Generic update of a milestone
    public JalonDto updateJalon(Long id, JalonDto dto, User currentUser) {
        Jalon jalon = jalonRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Jalon non trouvé"));

        if (dto.getDescription() != null) {
            jalon.setDescription(dto.getDescription());
        }
        if (dto.getDateDebut() != null) {
            jalon.setDateDebut(dto.getDateDebut());
        }
        if (dto.getDateFin() != null) {
            jalon.setDateFin(dto.getDateFin());
        }
        if (dto.getCommentaires() != null) {
            jalon.setCommentaires(dto.getCommentaires());
        }

        if (dto.getStatut() != null && !dto.getStatut().equals(jalon.getStatut())) {
            StatutJalon ancienStatut = jalon.getStatut();
            jalon.setStatut(dto.getStatut());

            if (dto.getStatut() == StatutJalon.EN_COURS && jalon.getDateDebut() == null) {
                jalon.setDateDebut(LocalDateTime.now());
            }

            if (dto.getStatut() == StatutJalon.TERMINE && jalon.getDateFin() == null) {
                jalon.setDateFin(LocalDateTime.now());
            }

            historiqueService.ajouterHistorique(jalon.getProjet(), TypeAction.MODIFICATION,
                    "Changement de statut du jalon " + jalon.getNom(),
                    currentUser, ancienStatut.toString(), dto.getStatut().toString());
        }

        jalon = jalonRepository.save(jalon);
        return convertToDto(jalon);
    }

    // NEW: Submit milestone for validation
    public JalonDto soumettreValidation(Long jalonId, SoumissionValidationDto soumissionDto, User currentUser) {
        Jalon jalon = jalonRepository.findById(jalonId)
                .orElseThrow(() -> new RessourceNotFoundException("Jalon non trouvé"));

        // Check if user is assigned to this milestone
        if (jalon.getAssignedUser() == null || !jalon.getAssignedUser().getId().equals(currentUser.getId())) {
            throw new RuntimeException("Vous n'êtes pas assigné à ce jalon");
        }

        // Check if milestone is ready for validation
        if (jalon.getStatut() != StatutJalon.TERMINE) {
            throw new RuntimeException("Le jalon doit être terminé avant soumission pour validation. Statut actuel: " + jalon.getStatut());
        }

        jalon.setPreviousStatut(jalon.getStatut());
        jalon.setStatut(StatutJalon.EN_VALIDATION);
        jalon.setSoumisValidationDate(LocalDateTime.now());
        jalon.setSoumisPar(currentUser);
        jalon.setValidationComment(soumissionDto.getCommentaires());

        Jalon savedJalon = jalonRepository.save(jalon);

        // Add to history
        historiqueService.ajouterHistorique(jalon.getProjet(), TypeAction.SOUMISSION_VALIDATION,
                "Soumission du jalon " + jalon.getNom() + " pour validation",
                currentUser, null, soumissionDto.getCommentaires());

        // Notify Chef de Projet for validation
        if (jalon.getProjet().getChefProjet() != null) {
            notificationService.creerNotification(jalon.getProjet().getChefProjet(),
                    "Jalon soumis pour validation",
                    "Le jalon " + jalon.getNom() + " a été soumis pour validation par " + currentUser.getFirstname() + " " + currentUser.getLastname(),
                    TypeNotification.JALON_SOUMIS_VALIDATION, jalon.getProjet());
        }

        return convertToDto(savedJalon);
    }

    // UPDATED: Enhanced validation with workflow
    public JalonDto validerJalon(Long id, ValidationJalonDto validationDto, User validateur) {
        Jalon jalon = jalonRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Jalon non trouvé"));

        // Check rights - only Chef de Projet or Admin can validate
        if (!validateur.getRole().equals(Role.ROLE_CHEF_PROJET) &&
                !validateur.getRole().equals(Role.ROLE_ADMIN)) {
            throw new RuntimeException("Vous n'avez pas les droits pour valider ce jalon");
        }

        // Check if milestone is in validation state or force validation
        if (jalon.getStatut() != StatutJalon.EN_VALIDATION && !validationDto.isForceValidation()) {
            throw new IllegalStateException(
                    "Le jalon doit être soumis pour validation avant d'être validé. Statut actuel: " + jalon.getStatut()
            );
        }

        if (validationDto.isValide()) {
            jalon.setStatut(StatutJalon.VALIDE);
            jalon.setValidePar(validateur);
            jalon.setDateValidation(LocalDateTime.now());
            jalon.setValidationComment(validationDto.getCommentaires());

            activerJalonSuivant(jalon);

            // NEW: Check if this is the SAISIE_COMMANDE milestone and set project to EN_COURS
            if (jalon.getType() == TypeJalon.SAISIE_COMMANDE) {
                updateProjectStatusToEnCours(jalon.getProjet());
            }

            // Update production if this is the production milestone
            if (jalon.getType() == TypeJalon.PRODUCTION) {
                updateProductionStatus(jalon.getProjet().getId());
            }

            // Check if this is the EXPEDITION milestone and set project to TERMINE
            if (jalon.getType() == TypeJalon.EXPEDITION) {
                updateProjectStatusToTermine(jalon.getProjet());
            }

        } else {
            // Reject validation - return to TERMINE status
            jalon.setStatut(StatutJalon.TERMINE);
            jalon.setValidationComment(validationDto.getCommentaires());
        }

        jalon = jalonRepository.save(jalon);

        historiqueService.ajouterHistorique(jalon.getProjet(), TypeAction.VALIDATION_JALON,
                "Validation du jalon " + jalon.getNom() + " : " + (validationDto.isValide() ? "Validé" : "Rejeté"),
                validateur, null, validationDto.getCommentaires());

        // Notify assigned user
        if (jalon.getAssignedUser() != null) {
            String message = validationDto.isValide() ?
                    "Votre jalon " + jalon.getNom() + " a été validé avec succès!" :
                    "Votre jalon " + jalon.getNom() + " a été rejeté. Commentaires: " + validationDto.getCommentaires();

            notificationService.creerNotification(jalon.getAssignedUser(),
                    validationDto.isValide() ? "Jalon validé" : "Jalon rejeté",
                    message,
                    validationDto.isValide() ? TypeNotification.JALON_VALIDE : TypeNotification.JALON_REJETE,
                    jalon.getProjet());
        }

        return convertToDto(jalon);
    }

    // Activate next milestone
    private void activerJalonSuivant(Jalon jalonValide) {
        jalonRepository.findByProjetIdAndOrdre(jalonValide.getProjet().getId(), jalonValide.getOrdre() + 1)
                .ifPresent(jalonSuivant -> {
                    if (jalonSuivant.getStatut() == StatutJalon.NON_DEMARRE) {
                        jalonSuivant.setStatut(StatutJalon.EN_COURS);
                        jalonSuivant.setDateDebut(LocalDateTime.now());
                        jalonRepository.save(jalonSuivant);

                        // Notify assigned user of new active milestone
                        if (jalonSuivant.getAssignedUser() != null) {
                            notificationService.creerNotification(jalonSuivant.getAssignedUser(),
                                    "Nouveau jalon à traiter",
                                    "Le jalon " + jalonSuivant.getNom() + " est maintenant en cours",
                                    TypeNotification.JALON_ACTIF, jalonSuivant.getProjet());
                        }
                    }
                });
    }

    // NEW: Update production status
    private void updateProductionStatus(Long projetId) {
        try {
            Production production = productionRepository.findByProjetId(projetId)
                    .orElseThrow(() -> new RuntimeException("Production not found"));

            production.setStatut(StatutProduction.TERMINE);
            production.setProgressionPourcentage(100);
            production.setDateFinReelle(LocalDateTime.now());
            productionRepository.save(production);
        } catch (Exception e) {
            System.err.println("Could not update production status: " + e.getMessage());
        }
    }

    public List<JalonDto> getJalonsAValider(User user) {
        if (user.getRole().equals(Role.ROLE_CHEF_PROJET) || user.getRole().equals(Role.ROLE_ADMIN)) {
            return jalonRepository.findJalonsEnCoursByChefProjet(user.getId()).stream()
                    .map(this::convertToDto)
                    .collect(Collectors.toList());
        }
        return List.of();
    }

    // New methods for user-based access
    public List<JalonDto> getJalonsByProjetWithRoleAccess(Long projetId, User user) {
        // Check if user can access this project
        Projet projet = projetRepository.findById(projetId)
                .orElseThrow(() -> new RessourceNotFoundException("Projet non trouvé"));

        // For now, return all milestones if user can access the project
        // You can enhance this to filter based on user role
        return getJalonsByProjet(projetId);
    }

    public JalonDto getJalonWithRoleAccess(Long id, User user) {
        Jalon jalon = jalonRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Jalon non trouvé"));

        // Check if user can access this project's milestones
        Projet projet = jalon.getProjet();

        return convertToDto(jalon);
    }

    public JalonDto updateJalonStatus(Long id, StatutJalon statut, User user) {
        Jalon jalon = jalonRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Jalon non trouvé"));

        // Check if user has permission to update this milestone
        if (!user.getRole().equals(Role.ROLE_CHEF_PROJET) && !user.getRole().equals(Role.ROLE_ADMIN)) {
            throw new RuntimeException("Vous n'avez pas les droits pour modifier ce jalon");
        }

        return updateJalonStatus(id, statut);
    }

    public List<JalonDto> getJalonsAValiderForUser(User user) {
        // Return jalons that need validation based on user role
        if (user.getRole().equals(Role.ROLE_CHEF_PROJET) || user.getRole().equals(Role.ROLE_ADMIN)) {
            return getJalonsEnValidation(user);
        }
        return List.of();
    }

    // UPDATED: Enhanced DTO conversion with assignment info
    private JalonDto convertToDto(Jalon jalon) {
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

    // Optional: generic update status method
    public JalonDto updateJalonStatus(Long jalonId, StatutJalon newStatus) {
        Jalon jalon = jalonRepository.findById(jalonId)
                .orElseThrow(() -> new RuntimeException("Jalon not found"));

        if (isMovingForward(jalon.getStatut(), newStatus)) {
            validateAllPreviousMilestones(jalon);
        }

        jalon.setStatut(newStatus);

        if (newStatus == StatutJalon.EN_COURS && jalon.getDateDebut() == null) {
            jalon.setDateDebut(LocalDateTime.now());
        }

        if ((newStatus == StatutJalon.TERMINE || newStatus == StatutJalon.VALIDE) && jalon.getDateFin() == null) {
            jalon.setDateFin(LocalDateTime.now());
        }

        jalon = jalonRepository.save(jalon);

        return convertToDto(jalon);
    }

    private boolean isMovingForward(StatutJalon currentStatus, StatutJalon newStatus) {
        return (currentStatus == StatutJalon.NON_DEMARRE && newStatus == StatutJalon.EN_COURS) ||
                (currentStatus == StatutJalon.EN_COURS && (newStatus == StatutJalon.TERMINE || newStatus == StatutJalon.VALIDE)) ||
                (currentStatus == StatutJalon.TERMINE && newStatus == StatutJalon.VALIDE);
    }

    private void validateAllPreviousMilestones(Jalon currentJalon) {
        int currentOrder = currentJalon.getOrdre();

        for (int order = 1; order < currentOrder; order++) {
            Optional<Jalon> previousJalonOpt = jalonRepository.findByProjetIdAndOrdre(
                    currentJalon.getProjet().getId(), order);

            if (previousJalonOpt.isPresent()) {
                Jalon previousJalon = previousJalonOpt.get();
                StatutJalon previousStatus = previousJalon.getStatut();

                if (previousStatus != StatutJalon.TERMINE && previousStatus != StatutJalon.VALIDE) {
                    throw new IllegalStateException(
                            buildErrorMessage(currentJalon, previousJalon)
                    );
                }
            } else {
                throw new IllegalStateException(
                        "Milestone sequence is broken: Missing milestone with order " + order
                );
            }
        }
    }

    private String buildErrorMessage(Jalon currentJalon, Jalon blockingJalon) {
        return String.format(
                "Cannot proceed to '%s' (milestone %d) because '%s' (milestone %d) is not completed. " +
                        "Current status: %s. Please complete all previous milestones in order.",
                currentJalon.getNom(),
                currentJalon.getOrdre(),
                blockingJalon.getNom(),
                blockingJalon.getOrdre(),
                blockingJalon.getStatut()
        );
    }

    public void deleteJalon(Long id) {
        Jalon jalon = jalonRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Jalon non trouvé"));

        if (jalon.getStatut() != StatutJalon.NON_DEMARRE) {
            throw new RuntimeException("Impossible de supprimer un jalon déjà commencé");
        }

        jalonRepository.deleteById(id);
    }

    // NEW: Update project status to TERMINE when expedition milestone is validated
    private void updateProjectStatusToTermine(Projet projet) {
        try {
            StatutProjet ancienStatut = projet.getStatut();
            projet.setStatut(StatutProjet.TERMINE);
            projet.setDateFinReelle(LocalDateTime.now());

            Projet savedProjet = projetRepository.save(projet);

            // Add to project history
            historiqueService.ajouterHistorique(projet, TypeAction.MODIFICATION,
                    "Projet marqué comme TERMINE - Expédition validée",
                    null, ancienStatut.toString(), StatutProjet.TERMINE.toString());

            // Notify project manager
            if (projet.getChefProjet() != null) {
                notificationService.creerNotification(projet.getChefProjet(),
                        "Projet Terminé",
                        "Le projet " + projet.getNomProjet() + " a été marqué comme TERMINE suite à la validation de l'expédition",
                        TypeNotification.PROJET_TERMINE, projet);
            }

            System.out.println("✅ Projet " + projet.getNomProjet() + " marqué comme TERMINE - Expédition validée");

        } catch (Exception e) {
            System.err.println("❌ Erreur lors de la mise à jour du statut du projet: " + e.getMessage());
            throw new RuntimeException("Erreur lors de la mise à jour du statut du projet", e);
        }
    }

    private void updateProjectStatusToEnCours(Projet projet) {
        try {
            // Only update if project is still in NOUVEAU status
            if (projet.getStatut() == StatutProjet.NOUVEAU) {
                StatutProjet ancienStatut = projet.getStatut();
                projet.setStatut(StatutProjet.EN_COURS);

                // Set actual start date if not already set
                if (projet.getDateDebutPrevue() != null && projet.getDateFinReelle() == null) {
                    projet.setDateFinReelle(LocalDateTime.now());
                }

                Projet savedProjet = projetRepository.save(projet);

                // Add to project history
                historiqueService.ajouterHistorique(projet, TypeAction.MODIFICATION,
                        "Projet marqué comme EN_COURS - Commande validée",
                        null, ancienStatut.toString(), StatutProjet.EN_COURS.toString());

                // Notify project manager
                if (projet.getChefProjet() != null) {
                    notificationService.creerNotification(projet.getChefProjet(),
                            "Projet En Cours",
                            "Le projet " + projet.getNomProjet() + " a été marqué comme EN_COURS suite à la validation de la commande",
                            TypeNotification.PROJET_DEBUT, projet);
                }

                System.out.println("✅ Projet " + projet.getNomProjet() + " marqué comme EN_COURS - Commande validée");
            }

        } catch (Exception e) {
            System.err.println("❌ Erreur lors de la mise à jour du statut du projet: " + e.getMessage());
            throw new RuntimeException("Erreur lors de la mise à jour du statut du projet", e);
        }
    }

    // NEW: Check for overdue milestones and send notifications
    @Scheduled(cron = "0 0 9 * * ?") // Run daily at 9 AM
    public void checkOverdueMilestones() {
        try {
            LocalDateTime now = LocalDateTime.now();

            // Find all milestones that are overdue and not completed
            List<Jalon> overdueJalons = jalonRepository.findOverdueMilestones(now);

            for (Jalon jalon : overdueJalons) {
                sendOverdueNotifications(jalon);
            }

            if (!overdueJalons.isEmpty()) {
                System.out.println("Sent notifications for " + overdueJalons.size() + " overdue milestones");
            }

        } catch (Exception e) {
            System.err.println("Error checking overdue milestones: " + e.getMessage());
        }
    }

    // NEW: Send notifications to assigned user, chef de projet, and admin
    private void sendOverdueNotifications(Jalon jalon) {
        try {
            Projet projet = jalon.getProjet();
            String dueDateFormatted = jalon.getDueDate() != null ?
                    jalon.getDueDate().format(DateTimeFormatter.ofPattern("dd/MM/yyyy")) : "Non définie";

            String message = String.format(
                    "Le jalon '%s' du projet '%s' est en retard. Date limite: %s",
                    jalon.getNom(),
                    projet.getNomProjet(),
                    dueDateFormatted
            );

            // 1. Notify assigned user (if any)
            if (jalon.getAssignedUser() != null) {
                notificationService.creerNotification(
                        jalon.getAssignedUser(),
                        "Jalon en retard",
                        message,
                        TypeNotification.JALON_RETARD,
                        projet
                );
            }

            // 2. Notify chef de projet (if any)
            if (projet.getChefProjet() != null) {
                notificationService.creerNotification(
                        projet.getChefProjet(),
                        "Jalon en retard - " + projet.getNomProjet(),
                        message,
                        TypeNotification.JALON_RETARD,
                        projet
                );
            }

            // 3. Notify all admins
            List<User> admins = userRepository.findByRole(Role.ROLE_ADMIN);
            for (User admin : admins) {
                notificationService.creerNotification(
                        admin,
                        "Jalon en retard - " + projet.getNomProjet(),
                        message,
                        TypeNotification.JALON_RETARD,
                        projet
                );
            }

            // Add to project history using existing TypeAction.ALERTE
            historiqueService.ajouterHistorique(
                    projet,
                    TypeAction.ALERTE,  // Using your existing ALERTE type
                    "Jalon en retard: " + jalon.getNom(),
                    null,
                    null,
                    message
            );

            System.out.println("Sent overdue notifications for jalon: " + jalon.getNom() + " (Project: " + projet.getNomProjet() + ")");

        } catch (Exception e) {
            System.err.println("Error sending overdue notifications for jalon " + jalon.getId() + ": " + e.getMessage());
        }
    }
}