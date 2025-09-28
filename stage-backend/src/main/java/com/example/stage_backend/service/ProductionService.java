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

    public ProductionDto startProduction(Long projetId, User user) {
        Projet projet = projetRepository.findById(projetId)
                .orElseThrow(() -> new RessourceNotFoundException("Projet non trouvé"));

        // Vérifier si une production existe déjà
        Production production = productionRepository.findByProjetId(projetId)
                .orElse(new Production());

        if (production.getId() == null) {
            production.setProjet(projet);
        }

        production.setStatut(StatutProduction.EN_COURS);
        production.setDateLancement(LocalDateTime.now());
        production.setLancePar(user);

        production = productionRepository.save(production);

        // Mettre à jour le jalon Production
        updateJalonProduction(projet, StatutJalon.EN_COURS);

        // Ajouter à l'historique
        historiqueService.ajouterHistorique(projet, TypeAction.MODIFICATION,
                "Lancement de la production",
                user, null, "Production démarrée");

        // Notifier le chef de projet
        if (projet.getChefProjet() != null && !projet.getChefProjet().getId().equals(user.getId())) {
            notificationService.creerNotification(projet.getChefProjet(),
                    "Production lancée",
                    "La production a démarré pour le projet " + projet.getReferenceProjet(),
                    TypeNotification.PRODUCTION_DEMARREE, projet);
        }

        return convertToDto(production);
    }

    public ProductionDto updateProductionStatus(Long projetId, UpdateProductionDto dto, User user) {
        Production production = productionRepository.findByProjetId(projetId)
                .orElseThrow(() -> new RessourceNotFoundException("Production non trouvée"));

        String ancienneValeur = "Statut: " + production.getStatut() +
                ", Progression: " + production.getProgressionPourcentage() + "%";

        if (dto.getStatut() != null) {
            production.setStatut(dto.getStatut());

            if (dto.getStatut() == StatutProduction.TERMINE) {
                production.setDateFinReelle(LocalDateTime.now());
                production.setProgressionPourcentage(100);
            }

            if (dto.getStatut() == StatutProduction.VALIDE) {
                production.setValidePar(user);
                updateJalonProduction(production.getProjet(), StatutJalon.VALIDE);
            }
        }

        if (dto.getProgressionPourcentage() != null) {
            production.setProgressionPourcentage(dto.getProgressionPourcentage());
        }

        if (dto.getDateFinPrevue() != null) {
            production.setDateFinPrevue(dto.getDateFinPrevue());
        }

        if (dto.getNotes() != null) {
            production.setNotes(dto.getNotes());
        }

        if (dto.getLigneProduction() != null) {
            production.setLigneProduction(dto.getLigneProduction());
        }

        if (dto.getResponsableProduction() != null) {
            production.setResponsableProduction(dto.getResponsableProduction());
        }

        production.setDateModification(LocalDateTime.now());
        production = productionRepository.save(production);

        String nouvelleValeur = "Statut: " + production.getStatut() +
                ", Progression: " + production.getProgressionPourcentage() + "%";

        // Ajouter à l'historique
        historiqueService.ajouterHistorique(production.getProjet(), TypeAction.MODIFICATION,
                "Mise à jour de la production",
                user, ancienneValeur, nouvelleValeur);

        return convertToDto(production);
    }

    public ProductionDto getProductionByProjet(Long projetId) {
        Production production = productionRepository.findByProjetId(projetId)
                .orElseThrow(() -> new RessourceNotFoundException("Production non trouvée pour ce projet"));
        return convertToDto(production);
    }

    public List<ProductionDto> getProductionsEnCours() {
        return productionRepository.findProductionsEnCours().stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public List<ProductionDto> getProductionsAValider() {
        return productionRepository.findProductionsAValider().stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    private void updateJalonProduction(Projet projet, StatutJalon statut) {
        jalonRepository.findByProjetIdAndType(projet.getId(), TypeJalon.PRODUCTION)
                .ifPresent(jalon -> {
                    jalon.setStatut(statut);
                    if (statut == StatutJalon.EN_COURS && jalon.getDateDebut() == null) {
                        jalon.setDateDebut(LocalDateTime.now());
                    }
                    if (statut == StatutJalon.VALIDE) {
                        jalon.setDateFin(LocalDateTime.now());
                        jalon.setDateValidation(LocalDateTime.now());
                    }
                    jalonRepository.save(jalon);
                });
    }

    private ProductionDto convertToDto(Production production) {
        ProductionDto dto = new ProductionDto();
        dto.setId(production.getId());
        dto.setProjetId(production.getProjet().getId());
        dto.setProjetReference(production.getProjet().getReferenceProjet());
        dto.setStatut(production.getStatut());
        dto.setDateLancement(production.getDateLancement());
        dto.setDateFinPrevue(production.getDateFinPrevue());
        dto.setDateFinReelle(production.getDateFinReelle());
        dto.setProgressionPourcentage(production.getProgressionPourcentage());
        dto.setNotes(production.getNotes());
        dto.setLigneProduction(production.getLigneProduction());
        dto.setResponsableProduction(production.getResponsableProduction());
        dto.setDateCreation(production.getDateCreation());
        dto.setDateModification(production.getDateModification());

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
}