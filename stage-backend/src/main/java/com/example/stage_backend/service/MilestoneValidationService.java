package com.example.stage_backend.service;

import com.example.stage_backend.model.*;
import com.example.stage_backend.repository.JalonRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

/**
 * Central service for validating milestone progression
 * This service MUST be used before ANY operation that depends on milestones
 */
@Service
@Transactional
public class MilestoneValidationService {

    @Autowired
    private JalonRepository jalonRepository;

    /**
     * Core validation method - checks if an operation can proceed based on milestone requirements
     */
    public ValidationResult canPerformOperation(Long projetId, TypeJalon requiredMilestone, User user) {
        List<Jalon> jalons = jalonRepository.findByProjetIdOrderByOrdreAsc(projetId);

        if (jalons.isEmpty()) {
            return ValidationResult.failure("No milestones found for this project");
        }

        // Find the target milestone
        Jalon targetJalon = jalons.stream()
                .filter(j -> j.getType() == requiredMilestone)
                .findFirst()
                .orElse(null);

        if (targetJalon == null) {
            return ValidationResult.failure("Required milestone " + requiredMilestone + " not found");
        }

        // Check if all previous milestones are completed
        StringBuilder incompleteMilestones = new StringBuilder();
        boolean allPreviousComplete = true;

        for (Jalon jalon : jalons) {
            // Only check milestones before the target
            if (jalon.getOrdre() >= targetJalon.getOrdre()) {
                break;
            }

            // Check if this milestone is complete
            if (jalon.getStatut() != StatutJalon.TERMINE && jalon.getStatut() != StatutJalon.VALIDE) {
                allPreviousComplete = false;
                incompleteMilestones.append("\n- ").append(jalon.getNom())
                        .append(" (Étape ").append(jalon.getOrdre()).append(")")
                        .append(" - Statut actuel: ").append(jalon.getStatut());
            }
        }

        if (!allPreviousComplete) {
            return ValidationResult.failure(
                    "Cannot proceed to " + targetJalon.getNom() +
                            ". The following milestones must be completed first:" +
                            incompleteMilestones.toString()
            );
        }

        // NEW: Check user role and assignment for the target milestone
        ValidationResult userValidation = validateUserAccess(targetJalon, user);
        if (!userValidation.isValid()) {
            return userValidation;
        }

        // Auto-update milestone to EN_COURS if it's NON_DEMARRE
        if (targetJalon.getStatut() == StatutJalon.NON_DEMARRE) {
            targetJalon.setStatut(StatutJalon.EN_COURS);
            targetJalon.setDateDebut(LocalDateTime.now());
            jalonRepository.save(targetJalon);
        }

        return ValidationResult.success();
    }

    /**
     * NEW: Validate user access to the milestone
     */
    private ValidationResult validateUserAccess(Jalon milestone, User user) {
        // Admin can access everything
        if (user.getRole() == Role.ROLE_ADMIN) {
            return ValidationResult.success();
        }

        // Chef de Projet can access everything in their projects
        if (user.getRole() == Role.ROLE_CHEF_PROJET) {
            return ValidationResult.success();
        }

        // Check if milestone is in a state that allows user interaction
        if (milestone.getStatut() != StatutJalon.EN_COURS &&
                milestone.getStatut() != StatutJalon.TERMINE &&
                milestone.getStatut() != StatutJalon.EN_VALIDATION) {
            return ValidationResult.failure(
                    "Milestone " + milestone.getNom() + " is not active. Current status: " + milestone.getStatut()
            );
        }

        // Check role-specific access
        switch (milestone.getType()) {
            case SAISIE_COMMANDE:
            case SAISIE_NOMENCLATURE:
            case PLANS_ARTICLES:
                if (user.getRole() != Role.ROLE_CHEF_PROJET && user.getRole() != Role.ROLE_ADMIN) {
                    return ValidationResult.failure(
                            "Only Chef de Projet and Admin can work on " + milestone.getNom()
                    );
                }
                break;

            case SAISIE_BONS_COMMANDE:
                if (user.getRole() != Role.ROLE_ACHETEUR && user.getRole() != Role.ROLE_ADMIN) {
                    return ValidationResult.failure(
                            "Only Acheteur and Admin can work on " + milestone.getNom()
                    );
                }
                break;

            case RECEPTION_ARTICLES:
            case EXPEDITION:
                if (user.getRole() != Role.ROLE_LOGISTIQUE && user.getRole() != Role.ROLE_ADMIN) {
                    return ValidationResult.failure(
                            "Only Logistique and Admin can work on " + milestone.getNom()
                    );
                }
                break;

            case PRODUCTION:
                if (user.getRole() != Role.ROLE_RESPONSABLE_PRODUCTION && user.getRole() != Role.ROLE_ADMIN) {
                    return ValidationResult.failure(
                            "Only Responsable Production and Admin can work on " + milestone.getNom()
                    );
                }
                break;
        }

        // Check if user is assigned to this milestone (for non-admin users)
        if (user.getRole() != Role.ROLE_ADMIN && milestone.getAssignedUser() != null) {
            if (!milestone.getAssignedUser().getId().equals(user.getId())) {
                String assignedUserName = milestone.getAssignedUser().getFirstname() + " " +
                        milestone.getAssignedUser().getLastname();
                return ValidationResult.failure(
                        "You are not assigned to this milestone. Currently assigned to: " + assignedUserName
                );
            }
        }

        return ValidationResult.success();
    }

    /**
     * Validate before creating Bon de Commande
     */
    public ValidationResult canCreateBonCommande(Long projetId, User user) {
        // Bon de commande requires SAISIE_NOMENCLATURE to be complete
        return canPerformOperation(projetId, TypeJalon.SAISIE_BONS_COMMANDE, user);
    }

    /**
     * Validate before creating Reception
     */
    public ValidationResult canCreateReception(Long projetId, User user) {
        // Reception requires SAISIE_BONS_COMMANDE to be complete
        return canPerformOperation(projetId, TypeJalon.RECEPTION_ARTICLES, user);
    }

    /**
     * Validate before starting Production
     */
    public ValidationResult canStartProduction(Long projetId, User user) {
        // Production requires PLANS_ARTICLES to be complete
        return canPerformOperation(projetId, TypeJalon.PRODUCTION, user);
    }

    /**
     * Validate before creating Expedition
     */
    public ValidationResult canCreateExpedition(Long projetId, User user) {
        // Expedition requires PRODUCTION to be complete
        return canPerformOperation(projetId, TypeJalon.EXPEDITION, user);
    }

    /**
     * NEW: Validate if user can view/access a project based on their role and assignments
     */
    public ValidationResult canAccessProject(Long projetId, User user) {
        // Admin and Chef de Projet can access all projects
        if (user.getRole() == Role.ROLE_ADMIN || user.getRole() == Role.ROLE_CHEF_PROJET) {
            return ValidationResult.success();
        }

        // Check if user is assigned to any milestone in this project
        boolean isAssignedToProject = jalonRepository.existsByProjetIdAndAssignedUserId(projetId, user.getId());
        if (isAssignedToProject) {
            return ValidationResult.success();
        }

        return ValidationResult.failure("You are not assigned to any milestones in this project");
    }

    /**
     * NEW: Get milestones that user can work on
     */
    public List<Jalon> getUserAccessibleMilestones(User user) {
        if (user.getRole() == Role.ROLE_ADMIN || user.getRole() == Role.ROLE_CHEF_PROJET) {
            // Return all active milestones - FIXED: Use individual status checks
            return jalonRepository.findByStatutIn(Arrays.asList(
                    StatutJalon.EN_COURS, StatutJalon.TERMINE, StatutJalon.EN_VALIDATION
            ));
        } else {
            // Return only milestones assigned to the user - FIXED: Use individual status checks
            return jalonRepository.findByAssignedUserIdAndStatutIn(
                    user.getId(),
                    Arrays.asList(StatutJalon.EN_COURS, StatutJalon.TERMINE, StatutJalon.EN_VALIDATION)
            );
        }
    }

    /**
     * NEW: Check if user can validate a specific milestone
     */
    public ValidationResult canValidateMilestone(Long jalonId, User user) {
        Jalon jalon = jalonRepository.findById(jalonId)
                .orElseThrow(() -> new RuntimeException("Milestone not found"));

        // Only Chef de Projet and Admin can validate milestones
        if (user.getRole() != Role.ROLE_CHEF_PROJET && user.getRole() != Role.ROLE_ADMIN) {
            return ValidationResult.failure("Only Chef de Projet and Admin can validate milestones");
        }

        // Milestone must be in validation state
        if (jalon.getStatut() != StatutJalon.EN_VALIDATION) {
            return ValidationResult.failure("Milestone must be submitted for validation first");
        }

        return ValidationResult.success();
    }

    /**
     * Get current active milestone for a project
     */
    public Optional<Jalon> getCurrentMilestone(Long projetId) {
        List<Jalon> jalons = jalonRepository.findByProjetIdOrderByOrdreAsc(projetId);
        return jalons.stream()
                .filter(j -> j.getStatut() == StatutJalon.EN_COURS)
                .findFirst();
    }

    /**
     * Get next milestone that should be worked on
     */
    public Optional<Jalon> getNextMilestone(Long projetId) {
        List<Jalon> jalons = jalonRepository.findByProjetIdOrderByOrdreAsc(projetId);
        return jalons.stream()
                .filter(j -> j.getStatut() == StatutJalon.NON_DEMARRE)
                .findFirst();
    }

    /**
     * Force complete a milestone (Admin only - for testing/emergency)
     */
    @Transactional
    public void forceCompleteMilestone(Long projetId, TypeJalon type, User user) {
        if (user.getRole() != Role.ROLE_ADMIN) {
            throw new SecurityException("Only admins can force complete milestones");
        }

        Jalon jalon = jalonRepository.findByProjetIdAndType(projetId, type)
                .orElseThrow(() -> new RuntimeException("Milestone not found"));

        jalon.setStatut(StatutJalon.VALIDE);
        jalon.setDateFin(LocalDateTime.now());
        jalon.setDateValidation(LocalDateTime.now());
        jalon.setValidePar(user);
        jalonRepository.save(jalon);

        // Activate next milestone
        activateNextMilestone(projetId, jalon.getOrdre());
    }

    private void activateNextMilestone(Long projetId, Integer currentOrder) {
        jalonRepository.findByProjetIdAndOrdre(projetId, currentOrder + 1)
                .ifPresent(nextJalon -> {
                    if (nextJalon.getStatut() == StatutJalon.NON_DEMARRE) {
                        nextJalon.setStatut(StatutJalon.EN_COURS);
                        nextJalon.setDateDebut(LocalDateTime.now());
                        jalonRepository.save(nextJalon);
                    }
                });
    }

    /**
     * Result class for validation
     */
    public static class ValidationResult {
        private final boolean valid;
        private final String message;

        private ValidationResult(boolean valid, String message) {
            this.valid = valid;
            this.message = message;
        }

        public static ValidationResult success() {
            return new ValidationResult(true, null);
        }

        public static ValidationResult failure(String message) {
            return new ValidationResult(false, message);
        }

        public boolean isValid() {
            return valid;
        }

        public String getMessage() {
            return message;
        }
    }
}