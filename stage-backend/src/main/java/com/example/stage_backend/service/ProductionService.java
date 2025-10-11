package com.example.stage_backend.service;

import com.example.stage_backend.dto.ProductionDto;
import com.example.stage_backend.dto.UpdateProductionDto;
import com.example.stage_backend.exception.RessourceNotFoundException;
import com.example.stage_backend.model.*;
import com.example.stage_backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class ProductionService {

    @Autowired
    private ProductionRepository productionRepository;

    @Autowired
    private ProjetRepository projetRepository;

    @Autowired
    private JalonRepository jalonRepository;

    @Autowired
    private HistoriqueProjetService historiqueService;

    @Autowired
    private NotificationService notificationService;

    public ProductionDto startProduction(Long projetId, UpdateProductionDto dto, User currentUser) {
        // Check if production already exists
        if (productionRepository.findByProjetId(projetId).isPresent()) {
            throw new RuntimeException("Une production existe déjà pour ce projet");
        }

        Projet projet = projetRepository.findById(projetId)
                .orElseThrow(() -> new RessourceNotFoundException("Projet non trouvé"));

        // Check if project has PRODUCTION milestone with EN_COURS status
        Jalon productionJalon = jalonRepository.findByProjetIdAndType(projetId, TypeJalon.PRODUCTION)
                .orElseThrow(() -> new RuntimeException("Jalon PRODUCTION non trouvé pour ce projet"));

        if (productionJalon.getStatut() != StatutJalon.EN_COURS) {
            throw new RuntimeException("Le jalon PRODUCTION doit être EN_COURS pour démarrer la production");
        }

        // Create new production with EN_COURS status immediately
        Production production = new Production();
        production.setProjet(projet);
        production.setStatut(StatutProduction.EN_COURS);
        production.setDateLancement(LocalDateTime.now());
        production.setLancePar(currentUser);
        production.setProgressionPourcentage(0); // Start at 0%

        // Set additional information from DTO - SIMPLIFIED
        if (dto.getDateFinPrevue() != null && !dto.getDateFinPrevue().isEmpty()) {
            try {
                // Convert string date to LocalDateTime
                LocalDateTime dateFinPrevue = LocalDateTime.parse(dto.getDateFinPrevue() + "T00:00:00");
                production.setDateFinPrevue(dateFinPrevue);
            } catch (Exception e) {
                throw new RuntimeException("Format de date invalide. Utilisez le format yyyy-MM-dd");
            }
        }

        // REMOVED: ligneProduction - not needed
        // REMOVED: responsableProduction - the person starting IS the responsible

        if (dto.getNotes() != null) {
            production.setNotes(dto.getNotes());
        }

        production = productionRepository.save(production);

        // Add to historique
        historiqueService.ajouterHistorique(projet, TypeAction.MODIFICATION,
                "Lancement de la production",
                currentUser, null, "Production démarrée - Statut: EN_COURS");

        // Notify chef de projet
        if (projet.getChefProjet() != null && !projet.getChefProjet().getId().equals(currentUser.getId())) {
            notificationService.creerNotification(projet.getChefProjet(),
                    "Production lancée",
                    "La production a démarré pour le projet " + projet.getReferenceProjet(),
                    TypeNotification.PRODUCTION_DEMARREE, projet);
        }

        return convertToDto(production);
    }

    public ProductionDto updateProductionStatus(Long projetId, UpdateProductionDto dto, User currentUser) {
        Production production = productionRepository.findByProjetId(projetId)
                .orElseThrow(() -> new RessourceNotFoundException("Production non trouvée"));

        String ancienneValeur = "Statut: " + production.getStatut() +
                ", Progression: " + production.getProgressionPourcentage() + "%";

        // Update status if provided
        if (dto.getStatut() != null) {
            production.setStatut(dto.getStatut());

            // Auto-complete progression when marked as TERMINE
            if (dto.getStatut() == StatutProduction.TERMINE) {
                production.setDateFinReelle(LocalDateTime.now());
                production.setProgressionPourcentage(100);
            }

            // Reset problem status if moving away from PROBLEME
            if (dto.getStatut() != StatutProduction.PROBLEME && production.getStatut() == StatutProduction.PROBLEME) {
                production.setDateFinPrevue(production.getDateFinPrevue()); // Keep original date
            }
        }

        // Update progression if provided (but respect TERMINE auto-completion)
        if (dto.getProgressionPourcentage() != null && production.getStatut() != StatutProduction.TERMINE) {
            production.setProgressionPourcentage(dto.getProgressionPourcentage());
        }

        // Update other fields
        if (dto.getDateFinPrevue() != null && !dto.getDateFinPrevue().isEmpty()) {
            try {
                // Convert string date to LocalDateTime
                LocalDateTime dateFinPrevue = LocalDateTime.parse(dto.getDateFinPrevue() + "T00:00:00");
                production.setDateFinPrevue(dateFinPrevue);
            } catch (Exception e) {
                throw new RuntimeException("Format de date invalide. Utilisez le format yyyy-MM-dd");
            }
        }

        if (dto.getNotes() != null) {
            production.setNotes(dto.getNotes());
        }

        // REMOVED: ligneProduction update
        // REMOVED: responsableProduction update

        // Auto-check for overdue productions
        checkAndUpdateOverdueProduction(production);

        production.setDateModification(LocalDateTime.now());
        production = productionRepository.save(production);

        String nouvelleValeur = "Statut: " + production.getStatut() +
                ", Progression: " + production.getProgressionPourcentage() + "%";

        // Add to historique
        historiqueService.ajouterHistorique(production.getProjet(), TypeAction.MODIFICATION,
                "Mise à jour de la production",
                currentUser, ancienneValeur, nouvelleValeur);

        return convertToDto(production);
    }

    // Simple status update method for checkbox interface
    public ProductionDto updateProductionStatutSimple(Long projetId, StatutProduction newStatut, User currentUser) {
        Production production = productionRepository.findByProjetId(projetId)
                .orElseThrow(() -> new RessourceNotFoundException("Production non trouvée"));

        String ancienneValeur = "Statut: " + production.getStatut();

        production.setStatut(newStatut);

        // Auto-manage progression based on status
        if (newStatut == StatutProduction.TERMINE) {
            production.setProgressionPourcentage(100);
            production.setDateFinReelle(LocalDateTime.now());
        } else if (newStatut == StatutProduction.EN_COURS) {
            // Keep current progression or set to appropriate value
            if (production.getProgressionPourcentage() == 0) {
                production.setProgressionPourcentage(10);
            }
        } else if (newStatut == StatutProduction.PROBLEME) {
            // When marking as problem, keep current progression
            // This allows tracking issues without resetting progress
        }

        production.setDateModification(LocalDateTime.now());
        production = productionRepository.save(production);

        String nouvelleValeur = "Statut: " + production.getStatut();

        historiqueService.ajouterHistorique(production.getProjet(), TypeAction.MODIFICATION,
                "Changement de statut production",
                currentUser, ancienneValeur, nouvelleValeur);

        return convertToDto(production);
    }

    // Mark production as having problems
    public ProductionDto markAsProblem(Long projetId, String problemDescription, User currentUser) {
        Production production = productionRepository.findByProjetId(projetId)
                .orElseThrow(() -> new RessourceNotFoundException("Production non trouvée"));

        String ancienneValeur = "Statut: " + production.getStatut();

        production.setStatut(StatutProduction.PROBLEME);
        if (problemDescription != null && !problemDescription.trim().isEmpty()) {
            String currentNotes = production.getNotes() != null ? production.getNotes() + "\n\n" : "";
            production.setNotes(currentNotes + "PROBLÈME SIGNALÉ: " + problemDescription);
        }

        production.setDateModification(LocalDateTime.now());
        production = productionRepository.save(production);

        String nouvelleValeur = "Statut: " + production.getStatut() + " (Problème signalé)";

        historiqueService.ajouterHistorique(production.getProjet(), TypeAction.MODIFICATION,
                "Problème signalé en production",
                currentUser, ancienneValeur, nouvelleValeur);

        // Notify chef de projet about the problem
        if (production.getProjet().getChefProjet() != null) {
            notificationService.creerNotification(production.getProjet().getChefProjet(),
                    "Problème en production",
                    "Un problème a été signalé pour la production du projet " + production.getProjet().getReferenceProjet(),
                    TypeNotification.PRODUCTION_PROBLEME, production.getProjet());
        }

        return convertToDto(production);
    }

    // Auto-check for overdue productions
    private void checkAndUpdateOverdueProduction(Production production) {
        if (production.getDateFinPrevue() != null &&
                production.getStatut() != StatutProduction.TERMINE &&
                production.getStatut() != StatutProduction.PROBLEME &&
                LocalDateTime.now().isAfter(production.getDateFinPrevue())) {

            // Production is overdue and not already marked as problem
            production.setStatut(StatutProduction.PROBLEME);

            String currentNotes = production.getNotes() != null ? production.getNotes() + "\n\n" : "";
            production.setNotes(currentNotes + "RETARD DÉTECTÉ: La date de fin prévue (" +
                    production.getDateFinPrevue().toLocalDate() + ") est dépassée.");
        }
    }

    // Get productions that are overdue
    public List<ProductionDto> getProductionsEnRetard() {
        return productionRepository.findByDateFinPrevueBeforeAndStatutNotAndStatutNot(
                        LocalDateTime.now(), StatutProduction.TERMINE, StatutProduction.PROBLEME)
                .stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public ProductionDto getProductionByProjet(Long projetId) {
        Production production = productionRepository.findByProjetId(projetId)
                .orElseThrow(() -> new RessourceNotFoundException("Production non trouvée pour ce projet"));
        return convertToDto(production);
    }

    public ProductionDto getProductionByProjet(Long projetId, User user) {
        if (!canUserViewProduction(projetId, user)) {
            throw new RuntimeException("Accès refusé");
        }
        return getProductionByProjet(projetId);
    }

    public List<ProductionDto> getAllProductionsForUser(User user) {
        switch(user.getRole()) {
            case ROLE_ADMIN:
            case ROLE_CHEF_PROJET:
            case ROLE_RESPONSABLE_PRODUCTION:
                return getAllProductions();
            default:
                return List.of();
        }
    }

    public List<ProductionDto> getProductionsEnCoursForUser(User user) {
        if (user.getRole() == Role.ROLE_ADMIN ||
                user.getRole() == Role.ROLE_CHEF_PROJET ||
                user.getRole() == Role.ROLE_RESPONSABLE_PRODUCTION) {
            return getProductionsEnCours();
        }
        return List.of();
    }

    public List<ProductionDto> getProductionsTerminesForUser(User user) {
        if (user.getRole() == Role.ROLE_ADMIN ||
                user.getRole() == Role.ROLE_CHEF_PROJET ||
                user.getRole() == Role.ROLE_RESPONSABLE_PRODUCTION) {
            return getProductionsTermines();
        }
        return List.of();
    }

    public List<ProductionDto> getProductionsAvecProblemesForUser(User user) {
        if (user.getRole() == Role.ROLE_ADMIN ||
                user.getRole() == Role.ROLE_CHEF_PROJET ||
                user.getRole() == Role.ROLE_RESPONSABLE_PRODUCTION) {
            return getProductionsAvecProblemes();
        }
        return List.of();
    }

    public List<ProductionDto> getProductionsEnRetardForUser(User user) {
        if (user.getRole() == Role.ROLE_ADMIN ||
                user.getRole() == Role.ROLE_CHEF_PROJET ||
                user.getRole() == Role.ROLE_RESPONSABLE_PRODUCTION) {
            return getProductionsEnRetard();
        }
        return List.of();
    }

    public boolean canUserViewProduction(Long projetId, User user) {
        if (user.getRole() == Role.ROLE_ADMIN) return true;

        Projet projet = projetRepository.findById(projetId).orElse(null);
        if (projet == null) return false;

        if (user.getRole() == Role.ROLE_CHEF_PROJET &&
                projet.getChefProjet() != null &&
                projet.getChefProjet().getId().equals(user.getId())) {
            return true;
        }

        return user.getRole() == Role.ROLE_RESPONSABLE_PRODUCTION;
    }

    private ProductionDto convertToDto(Production production) {
        ProductionDto dto = new ProductionDto();
        dto.setId(production.getId());
        dto.setProjetId(production.getProjet().getId());
        dto.setProjetNom(production.getProjet().getNomProjet());
        dto.setProjetReference(production.getProjet().getReferenceProjet());
        dto.setStatut(production.getStatut());
        dto.setDateLancement(production.getDateLancement());
        dto.setDateFinPrevue(production.getDateFinPrevue());
        dto.setDateFinReelle(production.getDateFinReelle());
        dto.setProgressionPourcentage(production.getProgressionPourcentage());
        dto.setNotes(production.getNotes());

        // REMOVED: ligneProduction
        // REMOVED: responsableProduction

        dto.setDateCreation(production.getDateCreation());
        dto.setDateModification(production.getDateModification());

        // Calculate if production is overdue
        if (production.getDateFinPrevue() != null &&
                production.getStatut() != StatutProduction.TERMINE &&
                production.getStatut() != StatutProduction.PROBLEME) {
            dto.setEnRetard(LocalDateTime.now().isAfter(production.getDateFinPrevue()));
        } else {
            dto.setEnRetard(false);
        }

        if (production.getLancePar() != null) {
            dto.setLanceParNom(production.getLancePar().getFirstname() + " " +
                    production.getLancePar().getLastname());
        }

        if (production.getValidePar() != null) {
            dto.setValideParNom(production.getValidePar().getFirstname() + " " +
                    production.getValidePar().getLastname());
        }

        return dto;
    }

    public List<ProductionDto> getAllProductions() {
        return productionRepository.findAll()
                .stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public List<ProductionDto> getProductionsEnCours() {
        return productionRepository.findByStatut(StatutProduction.EN_COURS)
                .stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public List<ProductionDto> getProductionsTermines() {
        return productionRepository.findByStatut(StatutProduction.TERMINE)
                .stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public List<ProductionDto> getProductionsAvecProblemes() {
        return productionRepository.findByStatut(StatutProduction.PROBLEME)
                .stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public void deleteProduction(Long id) {
        Production production = productionRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Production non trouvée"));

        if (production.getStatut() != StatutProduction.NON_DEMARRE) {
            throw new RuntimeException("Impossible de supprimer une production déjà commencée");
        }

        productionRepository.deleteById(id);
    }
}