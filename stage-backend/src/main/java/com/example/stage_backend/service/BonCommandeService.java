package com.example.stage_backend.service;

import com.example.stage_backend.dto.*;
import com.example.stage_backend.exception.RessourceNotFoundException;
import com.example.stage_backend.model.*;
import com.example.stage_backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;

@Service
@Transactional
public class BonCommandeService {

    @Autowired
    private BonCommandeRepository bonCommandeRepository;

    @Autowired
    private ProjetRepository projetRepository;

    @Autowired
    private FournisseurRepository fournisseurRepository;

    @Autowired
    private NomenclatureRepository nomenclatureRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private HistoriqueProjetService historiqueService;

    @Autowired
    private NotificationService notificationService;

    public BonCommandeDto createBonCommandeWithUser(CreateBonCommandeDto dto, User user) {
        Projet projet = projetRepository.findById(dto.getProjetId())
                .orElseThrow(() -> new RessourceNotFoundException("Projet non trouvé"));

        Fournisseur fournisseur = fournisseurRepository.findById(dto.getFournisseurId())
                .orElseThrow(() -> new RessourceNotFoundException("Fournisseur non trouvé"));

        // We already have the user, no need to look it up
        String numeroBon = generateNumeroBon();

        BonCommande bonCommande = new BonCommande();
        bonCommande.setNumeroBon(numeroBon);
        bonCommande.setProjet(projet);
        bonCommande.setFournisseur(fournisseur);
        bonCommande.setDateCommande(dto.getDateCommande());
        bonCommande.setDateLivraisonPrevue(dto.getDateLivraisonPrevue());
        bonCommande.setNotes(dto.getNotes());
        bonCommande.setStatut(StatutBonCommande.BROUILLON);
        bonCommande.setCreePar(user);

        bonCommande = bonCommandeRepository.save(bonCommande);

        // Create order lines
        BigDecimal montantTotal = BigDecimal.ZERO;
        List<LigneBonCommande> lignes = new ArrayList<>();

        for (LigneBonCommandeDto ligneDto : dto.getLignes()) {
            LigneBonCommande ligne = new LigneBonCommande();
            ligne.setBonCommande(bonCommande);

            if (ligneDto.getNomenclatureId() != null) {
                Nomenclature nomenclature = nomenclatureRepository.findById(ligneDto.getNomenclatureId())
                        .orElseThrow(() -> new RessourceNotFoundException("Nomenclature non trouvée"));
                ligne.setNomenclature(nomenclature);
                ligne.setReference(nomenclature.getReference());
                ligne.setDesignation(nomenclature.getDesignation());

                nomenclature.setStatut(StatutNomenclature.COMMANDE);
                nomenclature.setBonCommande(bonCommande);
                nomenclatureRepository.save(nomenclature);
            } else {
                ligne.setReference(ligneDto.getReference());
                ligne.setDesignation(ligneDto.getDesignation());
            }

            ligne.setQuantite(ligneDto.getQuantite());
            ligne.setUnite(ligneDto.getUnite());
            ligne.setPrixUnitaire(ligneDto.getPrixUnitaire());

            BigDecimal montantLigne = ligneDto.getPrixUnitaire()
                    .multiply(BigDecimal.valueOf(ligneDto.getQuantite()));
            ligne.setMontantLigne(montantLigne);

            montantTotal = montantTotal.add(montantLigne);
            lignes.add(ligne);
        }

        bonCommande.setLignes(lignes);
        bonCommande.setMontantTotal(montantTotal);
        bonCommande = bonCommandeRepository.save(bonCommande);

        // Add to history
        historiqueService.ajouterHistorique(projet, TypeAction.AJOUT_BON_COMMANDE,
                "Création du bon de commande " + numeroBon,
                user, null, "Montant: " + montantTotal);

        // Notify project manager
        if (projet.getChefProjet() != null && !projet.getChefProjet().getId().equals(user.getId())) {
            notificationService.creerNotification(projet.getChefProjet(),
                    "Nouveau bon de commande",
                    "Un bon de commande a été créé pour le projet " + projet.getReferenceProjet(),
                    TypeNotification.BON_COMMANDE_CREE, projet);
        }

        return convertToDto(bonCommande);
    }

    public List<BonCommandeDto> getAllBonsCommande() {
        return bonCommandeRepository.findAll().stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public List<BonCommandeDto> getBonsCommandeByProjet(Long projetId) {
        return bonCommandeRepository.findByProjetId(projetId).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public BonCommandeDto getBonCommande(Long id) {
        BonCommande bonCommande = bonCommandeRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Bon de commande non trouvé"));
        return convertToDto(bonCommande);
    }

    public BonCommandeDto updateStatutBonCommande(Long id, StatutBonCommande nouveauStatut, String userEmail) {
        BonCommande bonCommande = bonCommandeRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Bon de commande non trouvé"));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RessourceNotFoundException("Utilisateur non trouvé"));

        StatutBonCommande ancienStatut = bonCommande.getStatut();
        bonCommande.setStatut(nouveauStatut);

        bonCommande = bonCommandeRepository.save(bonCommande);

        // Ajouter à l'historique
        historiqueService.ajouterHistorique(bonCommande.getProjet(), TypeAction.CHANGEMENT_STATUT,
                "Changement de statut du bon de commande " + bonCommande.getNumeroBon(),
                user, ancienStatut.toString(), nouveauStatut.toString());

        return convertToDto(bonCommande);
    }

    public List<BonCommandeDto> getCommandesEnRetard() {
        LocalDate today = LocalDate.now();
        return bonCommandeRepository.findCommandesEnRetard(today).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    private String generateNumeroBon() {
        String prefix = "BC-" + LocalDate.now().getYear() + "-";
        String suffix = UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        return prefix + suffix;
    }

    private BonCommandeDto convertToDto(BonCommande bonCommande) {
        BonCommandeDto dto = new BonCommandeDto();
        dto.setId(bonCommande.getId());
        dto.setNumeroBon(bonCommande.getNumeroBon());
        dto.setProjetId(bonCommande.getProjet().getId());
        dto.setProjetReference(bonCommande.getProjet().getReferenceProjet());

        if (bonCommande.getFournisseur() != null) {
            dto.setFournisseurId(bonCommande.getFournisseur().getId());
            dto.setFournisseurNom(bonCommande.getFournisseur().getNom());
        }

        dto.setDateCreation(bonCommande.getDateCreation());
        dto.setDateCommande(bonCommande.getDateCommande());
        dto.setDateLivraisonPrevue(bonCommande.getDateLivraisonPrevue());
        dto.setMontantTotal(bonCommande.getMontantTotal());
        dto.setStatut(bonCommande.getStatut());
        dto.setNotes(bonCommande.getNotes());
        dto.setFichierPdf(bonCommande.getFichierPdf());

        if (bonCommande.getCreePar() != null) {
            dto.setCreeParNom(bonCommande.getCreePar().getFirstname() + " " + bonCommande.getCreePar().getLastname());
        }

        // Convertir les lignes
        List<LigneBonCommandeDto> lignesDto = bonCommande.getLignes().stream()
                .map(this::convertLigneToDto)
                .collect(Collectors.toList());
        dto.setLignes(lignesDto);

        return dto;
    }

    private LigneBonCommandeDto convertLigneToDto(LigneBonCommande ligne) {
        LigneBonCommandeDto dto = new LigneBonCommandeDto();
        dto.setId(ligne.getId());

        if (ligne.getNomenclature() != null) {
            dto.setNomenclatureId(ligne.getNomenclature().getId());
        }

        dto.setReference(ligne.getReference());
        dto.setDesignation(ligne.getDesignation());
        dto.setQuantite(ligne.getQuantite());
        dto.setUnite(ligne.getUnite());
        dto.setPrixUnitaire(ligne.getPrixUnitaire());
        dto.setMontantLigne(ligne.getMontantLigne());
        dto.setQuantite(ligne.getQuantite());

        return dto;
    }

    public BonCommandeDto uploadBonCommandePdf(Long bonCommandeId, MultipartFile file, User user)
            throws IOException {

        BonCommande bonCommande = bonCommandeRepository.findById(bonCommandeId)
                .orElseThrow(() -> new RessourceNotFoundException("Bon de commande non trouvé"));

        // Create upload directory if it doesn't exist
        String uploadDir = "uploads/bons-commande/";
        Path uploadPath = Paths.get(uploadDir);
        if (!Files.exists(uploadPath)) {
            Files.createDirectories(uploadPath);
        }

        // Save file
        String fileName = UUID.randomUUID().toString() + "_" + file.getOriginalFilename();
        Path filePath = uploadPath.resolve(fileName);
        Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

        // Update bon de commande
        bonCommande.setFichierPdf(filePath.toString());
        bonCommande = bonCommandeRepository.save(bonCommande);

        // Add to history
        historiqueService.ajouterHistorique(bonCommande.getProjet(), TypeAction.AJOUT_DOCUMENT,
                "Ajout du PDF pour bon de commande " + bonCommande.getNumeroBon(),
                user, null, "Fichier: " + file.getOriginalFilename());

        return convertToDto(bonCommande);
    }

    public byte[] downloadBonCommandePdf(Long bonCommandeId) throws IOException {
        BonCommande bonCommande = bonCommandeRepository.findById(bonCommandeId)
                .orElseThrow(() -> new RessourceNotFoundException("Bon de commande non trouvé"));

        if (bonCommande.getFichierPdf() == null) {
            throw new RessourceNotFoundException("Aucun PDF associé à ce bon de commande");
        }

        Path filePath = Paths.get(bonCommande.getFichierPdf());
        return Files.readAllBytes(filePath);
    }
}