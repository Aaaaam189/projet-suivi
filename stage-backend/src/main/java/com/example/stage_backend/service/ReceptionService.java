package com.example.stage_backend.service;

import com.example.stage_backend.dto.*;
import com.example.stage_backend.exception.RessourceNotFoundException;
import com.example.stage_backend.model.*;
import com.example.stage_backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional
public class ReceptionService {

    @Autowired
    private ReceptionRepository receptionRepository;

    @Autowired
    private BonCommandeRepository bonCommandeRepository;

    @Autowired
    private ProjetRepository projetRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private NomenclatureRepository nomenclatureRepository;

    @Autowired
    private HistoriqueProjetService historiqueService;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private MilestoneValidationService milestoneValidationService;

    @Autowired
    private JalonRepository jalonRepository;

    public ReceptionDto createReceptionWithUser(CreateReceptionDto dto, User user) {
        // Get purchase order
        BonCommande bonCommande = bonCommandeRepository.findById(dto.getBonCommandeId())
                .orElseThrow(() -> new RessourceNotFoundException("Bon de commande non trouvé"));

        // Get project - either from DTO or from purchase order
        Projet projet;
        if (dto.getProjetId() != null) {
            projet = projetRepository.findById(dto.getProjetId())
                    .orElseThrow(() -> new RessourceNotFoundException("Projet non trouvé"));
        } else {
            projet = bonCommande.getProjet();
        }

        Long projetId = projet.getId();

        // ✅ Enhanced milestone validation with project context
        MilestoneValidationService.ValidationResult validation =
                milestoneValidationService.canCreateReception(projetId, user);
        if (!validation.isValid()) {
            throw new IllegalStateException("Cannot create reception: " + validation.getMessage());
        }

        // Generate reception number
        String numeroReception = generateNumeroReception();

        Reception reception = new Reception();
        reception.setNumeroReception(numeroReception);
        reception.setBonCommande(bonCommande);
        reception.setProjet(projet); // FIXED: Use the 'projet' variable
        reception.setNumeroBonLivraison(dto.getNumeroBonLivraison());
        reception.setCommentaires(dto.getCommentaires());
        reception.setReceptionnePar(user);
        reception.setStatut(StatutReception.EN_COURS);
        reception.setDateReception(LocalDateTime.now());

        reception = receptionRepository.save(reception);

        // Process reception lines
        List<LigneReception> lignes = new ArrayList<>();
        boolean toutRecu = true;
        boolean hasNonConforme = false;
        boolean hasPartial = false;
        int totalLignes = dto.getLignes().size();
        int lignesConformes = 0;
        int lignesNonConformes = 0;
        int lignesPartielles = 0;

        for (LigneReceptionDto ligneDto : dto.getLignes()) {
            LigneBonCommande ligneBonCommande = bonCommande.getLignes().stream()
                    .filter(l -> l.getId().equals(ligneDto.getLigneBonCommandeId()))
                    .findFirst()
                    .orElseThrow(() -> new RessourceNotFoundException("Ligne de bon de commande non trouvée"));

            LigneReception ligne = new LigneReception();
            ligne.setReception(reception);
            ligne.setLigneBonCommande(ligneBonCommande);
            ligne.setQuantiteRecue(ligneDto.getQuantiteRecue());
            ligne.setQuantiteConforme(ligneDto.getQuantiteConforme());
            ligne.setRemarques(ligneDto.getRemarques());
            ligne.setStatut(ligneDto.getStatut());

            // Track issues and statistics
            switch (ligneDto.getStatut()) {
                case CONFORME:
                    lignesConformes++;
                    break;
                case NON_CONFORME:
                    lignesNonConformes++;
                    hasNonConforme = true;
                    break;
                case PARTIEL:
                    lignesPartielles++;
                    hasPartial = true;
                    break;
            }

            // Update received quantity on order line
            ligneBonCommande.setQuantiteRecue(
                    ligneBonCommande.getQuantiteRecue() + ligneDto.getQuantiteRecue()
            );

            // Update nomenclature if it exists
            if (ligneBonCommande.getNomenclature() != null) {
                Nomenclature nomenclature = ligneBonCommande.getNomenclature();
                nomenclature.setQuantiteRecue(
                        nomenclature.getQuantiteRecue() + ligneDto.getQuantiteRecue()
                );

                if (nomenclature.getQuantiteRecue() >= nomenclature.getQuantite()) {
                    nomenclature.setStatut(StatutNomenclature.RECU);
                } else {
                    nomenclature.setStatut(StatutNomenclature.PARTIELLEMENT_RECU);
                    toutRecu = false;
                }

                nomenclatureRepository.save(nomenclature);
            }

            if (ligneBonCommande.getQuantiteRecue() < ligneBonCommande.getQuantite()) {
                toutRecu = false;
            }

            lignes.add(ligne);
        }

        reception.setLignes(lignes);
        reception = receptionRepository.save(reception);

        // Update purchase order status
        if (toutRecu) {
            bonCommande.setStatut(StatutBonCommande.RECU);
        } else {
            bonCommande.setStatut(StatutBonCommande.PARTIELLEMENT_RECU);
        }
        bonCommandeRepository.save(bonCommande);

        // ✅ SIMPLE IMPACT ASSESSMENT - FIXED: Use the 'projet' variable
        assessReceptionImpact(projet, hasNonConforme, hasPartial, reception,
                lignesConformes, lignesNonConformes, lignesPartielles, totalLignes);

        // Add to history - FIXED: Use the 'projet' variable
        historiqueService.ajouterHistorique(projet, TypeAction.RECEPTION,
                "Réception pour le bon de commande " + bonCommande.getNumeroBon(),
                user, null, "Numéro de réception: " + numeroReception);

        // Smart notifications based on reception quality - FIXED: Use the 'projet' variable
        notifyBasedOnReceptionQuality(projet, bonCommande, reception,
                hasNonConforme, hasPartial,
                lignesConformes, lignesNonConformes, lignesPartielles, totalLignes);

        return convertToDto(reception);
    }

    /**
     * SIMPLE IMPACT ASSESSMENT - Uses existing project statuses
     */
    private void assessReceptionImpact(Projet projet, boolean hasNonConforme,
                                       boolean hasPartial, Reception reception,
                                       int conformes, int nonConformes, int partielles, int total) {

        if (hasNonConforme) {
            // 🔴 CRITICAL: Non-conforming items - put project on hold
            projet.setStatut(StatutProjet.EN_ATTENTE);
            projetRepository.save(projet);

            historiqueService.ajouterHistorique(projet, TypeAction.MODIFICATION,
                    "Projet en attente: " + nonConformes + " article(s) non conforme(s) sur " + total,
                    reception.getReceptionnePar(), "EN_COURS", "EN_ATTENTE");

        } else if (hasPartial) {
            // 🟡 WARNING: Partial delivery - project continues but with alert
            // Don't change project status - let it continue but notify
            historiqueService.ajouterHistorique(projet, TypeAction.MODIFICATION,
                    "Livraison partielle: " + partielles + " article(s) partiellement livré(s) sur " + total,
                    reception.getReceptionnePar(), null, null);
        } else {
            // 🟢 SUCCESS: Everything conforms and complete
            historiqueService.ajouterHistorique(projet, TypeAction.MODIFICATION,
                    "Réception complète: tous les " + total + " articles conformes",
                    reception.getReceptionnePar(), null, null);
        }
    }

    /**
     * SMART NOTIFICATIONS - Uses your existing notification types
     */
    private void notifyBasedOnReceptionQuality(Projet projet, BonCommande bonCommande,
                                               Reception reception, boolean hasNonConforme,
                                               boolean hasPartial, int conformes,
                                               int nonConformes, int partielles, int total) {

        // Build notification message with details
        StringBuilder messageBuilder = new StringBuilder();
        messageBuilder.append("Réception ").append(reception.getNumeroReception())
                .append(" pour le projet ").append(projet.getReferenceProjet())
                .append(": ");

        if (hasNonConforme) {
            messageBuilder.append("🚨 ").append(nonConformes).append(" article(s) NON CONFORME(S)");
        } else if (hasPartial) {
            messageBuilder.append("⚠️ ").append(partielles).append(" livraison(s) PARTIELLE(S)");
        } else {
            messageBuilder.append("✅ Tous les ").append(total).append(" articles CONFORMES");
        }

        String fullMessage = messageBuilder.toString();

        // Determine notification type based on severity
        TypeNotification notificationType;
        if (hasNonConforme) {
            notificationType = TypeNotification.ALERTE;  // 🔴 Use existing ALERTE type
        } else if (hasPartial) {
            notificationType = TypeNotification.RAPPEL;  // 🟡 Use existing RAPPEL type
        } else {
            notificationType = TypeNotification.RECEPTION_ARTICLES;  // 🟢 Use existing type
        }

        // Notify project manager (always)
        if (projet.getChefProjet() != null) {
            String title = hasNonConforme ? "🚨 Problème Qualité - Réception" :
                    hasPartial ? "⚠️ Livraison Partielle" : "✅ Réception Complète";

            notificationService.creerNotification(projet.getChefProjet(),
                    title, fullMessage, notificationType, projet);
        }

        // Notify buyer/creator of purchase order
        if (bonCommande.getCreePar() != null && !bonCommande.getCreePar().equals(projet.getChefProjet())) {
            notificationService.creerNotification(bonCommande.getCreePar(),
                    "Réception Articles", fullMessage, notificationType, projet);
        }

        // Additional alert for critical quality issues
        if (hasNonConforme && nonConformes > (total / 2)) {
            // If more than 50% are non-conforming, send additional alert
            String criticalMessage = "URGENT: Plus de 50% des articles sont non conformes (" +
                    nonConformes + "/" + total + "). Intervention requise.";

            if (projet.getChefProjet() != null) {
                notificationService.creerNotification(projet.getChefProjet(),
                        "🚨 URGENT - Problème Qualité Critique",
                        criticalMessage, TypeNotification.ALERTE, projet);
            }
        }
    }

    public List<ReceptionDto> getAllReceptions() {
        return receptionRepository.findAll().stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public List<ReceptionDto> getReceptionsByBonCommande(Long bonCommandeId) {
        return receptionRepository.findByBonCommandeId(bonCommandeId).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public List<ReceptionDto> getReceptionsByProjet(Long projetId) {
        return receptionRepository.findByProjetId(projetId).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public ReceptionDto validerReception(Long id, User user) {
        Reception reception = receptionRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Réception non trouvée"));

        reception.setStatut(StatutReception.VALIDE);
        reception = receptionRepository.save(reception);

        historiqueService.ajouterHistorique(reception.getBonCommande().getProjet(), TypeAction.MODIFICATION,
                "Validation de la réception " + reception.getNumeroReception(),
                user, "EN_COURS", "VALIDE");

        return convertToDto(reception);
    }

    private String generateNumeroReception() {
        String prefix = "REC-" + LocalDateTime.now().getYear() + "-";
        String suffix = UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        return prefix + suffix;
    }

    private ReceptionDto convertToDto(Reception reception) {
        ReceptionDto dto = new ReceptionDto();
        dto.setId(reception.getId());
        dto.setNumeroReception(reception.getNumeroReception());
        dto.setBonCommandeId(reception.getBonCommande().getId());
        dto.setNumeroBonCommande(reception.getBonCommande().getNumeroBon());

        // NEW: Include project information
        dto.setProjetId(reception.getProjet().getId());
        dto.setProjetReference(reception.getProjet().getReferenceProjet());

        dto.setDateReception(reception.getDateReception());
        dto.setNumeroBonLivraison(reception.getNumeroBonLivraison());
        dto.setCommentaires(reception.getCommentaires());
        dto.setStatut(reception.getStatut());

        if (reception.getReceptionnePar() != null) {
            dto.setReceptionneParNom(reception.getReceptionnePar().getFirstname() + " " +
                    reception.getReceptionnePar().getLastname());
        }

        // Convertir les lignes
        List<LigneReceptionDto> lignesDto = reception.getLignes().stream()
                .map(this::convertLigneToDto)
                .collect(Collectors.toList());
        dto.setLignes(lignesDto);

        return dto;
    }

    private LigneReceptionDto convertLigneToDto(LigneReception ligne) {
        LigneReceptionDto dto = new LigneReceptionDto();
        dto.setId(ligne.getId());
        dto.setLigneBonCommandeId(ligne.getLigneBonCommande().getId());
        dto.setQuantiteRecue(ligne.getQuantiteRecue());
        dto.setQuantiteConforme(ligne.getQuantiteConforme());
        dto.setRemarques(ligne.getRemarques());
        dto.setStatut(ligne.getStatut());
        return dto;
    }

    public void deleteReception(Long id) {
        Reception reception = receptionRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Réception non trouvée"));

        if (reception.getStatut() == StatutReception.VALIDE) {
            throw new RuntimeException("Impossible de supprimer une réception validée");
        }

        for (LigneReception ligne : reception.getLignes()) {
            LigneBonCommande ligneBonCommande = ligne.getLigneBonCommande();
            ligneBonCommande.setQuantiteRecue(
                    ligneBonCommande.getQuantiteRecue() - ligne.getQuantiteRecue()
            );

            if (ligneBonCommande.getNomenclature() != null) {
                Nomenclature nomenclature = ligneBonCommande.getNomenclature();
                nomenclature.setQuantiteRecue(
                        nomenclature.getQuantiteRecue() - ligne.getQuantiteRecue()
                );
                nomenclatureRepository.save(nomenclature);
            }
        }

        receptionRepository.deleteById(id);
    }
}