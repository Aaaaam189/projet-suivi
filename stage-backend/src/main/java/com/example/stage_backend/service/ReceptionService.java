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
    private UserRepository userRepository;

    @Autowired
    private NomenclatureRepository nomenclatureRepository;

    @Autowired
    private HistoriqueProjetService historiqueService;

    @Autowired
    private NotificationService notificationService;

    public ReceptionDto createReceptionWithUser(CreateReceptionDto dto, User user) {
        BonCommande bonCommande = bonCommandeRepository.findById(dto.getBonCommandeId())
                .orElseThrow(() -> new RessourceNotFoundException("Bon de commande non trouvé"));

        // No need to look up the user - we already have it!

        // Générer un numéro de réception unique
        String numeroReception = generateNumeroReception();

        Reception reception = new Reception();
        reception.setNumeroReception(numeroReception);
        reception.setBonCommande(bonCommande);
        reception.setNumeroBonLivraison(dto.getNumeroBonLivraison());
        reception.setCommentaires(dto.getCommentaires());
        reception.setReceptionnePar(user);
        reception.setStatut(StatutReception.EN_COURS);

        reception = receptionRepository.save(reception);

        // Créer les lignes de réception
        List<LigneReception> lignes = new ArrayList<>();
        boolean toutRecu = true;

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

            // Mettre à jour la quantité reçue sur la ligne de commande
            ligneBonCommande.setQuantiteRecue(
                    ligneBonCommande.getQuantiteRecue() + ligneDto.getQuantiteRecue()
            );

            // Mettre à jour la nomenclature si elle existe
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

        // Mettre à jour le statut du bon de commande
        if (toutRecu) {
            bonCommande.setStatut(StatutBonCommande.RECU);
        } else {
            bonCommande.setStatut(StatutBonCommande.PARTIELLEMENT_RECU);
        }
        bonCommandeRepository.save(bonCommande);

        // Ajouter à l'historique
        historiqueService.ajouterHistorique(bonCommande.getProjet(), TypeAction.RECEPTION,
                "Réception pour le bon de commande " + bonCommande.getNumeroBon(),
                user, null, "Numéro de réception: " + numeroReception);

        // Notifier le chef de projet et l'acheteur
        Projet projet = bonCommande.getProjet();
        if (projet.getChefProjet() != null) {
            notificationService.creerNotification(projet.getChefProjet(),
                    "Réception d'articles",
                    "Des articles ont été réceptionnés pour le projet " + projet.getReferenceProjet(),
                    TypeNotification.RECEPTION_ARTICLES, projet);
        }

        return convertToDto(reception);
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

    public ReceptionDto validerReception(Long id, String userEmail) {
        Reception reception = receptionRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Réception non trouvée"));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RessourceNotFoundException("Utilisateur non trouvé"));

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
}

