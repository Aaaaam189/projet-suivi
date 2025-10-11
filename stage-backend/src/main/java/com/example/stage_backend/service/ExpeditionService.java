package com.example.stage_backend.service;

import com.example.stage_backend.dto.*;
import com.example.stage_backend.exception.RessourceNotFoundException;
import com.example.stage_backend.model.*;
import com.example.stage_backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional
public class ExpeditionService {

    @Autowired
    private ExpeditionRepository expeditionRepository;

    @Autowired
    private ProjetRepository projetRepository;

    @Autowired
    private BonCommandeRepository bonCommandeRepository;

    @Autowired
    private NomenclatureRepository nomenclatureRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private HistoriqueProjetService historiqueService;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private JalonRepository jalonRepository;

    @Autowired
    private MilestoneValidationService milestoneValidationService;

    private final String uploadDir = "uploads/expeditions/";

    public ExpeditionDto createExpedition(CreateExpeditionDto dto, User currentUser) {
        // FIXED: Parameter name changed from 'user' to 'currentUser'
        MilestoneValidationService.ValidationResult validation =
                milestoneValidationService.canCreateExpedition(dto.getProjetId(), currentUser);

        if (!validation.isValid()) {
            throw new IllegalStateException("Cannot create expedition: " + validation.getMessage());
        }

        Projet projet = projetRepository.findById(dto.getProjetId())
                .orElseThrow(() -> new RuntimeException("Projet not found"));

        // FIXED: Set destinataire to client name automatically
        String destinataire = projet.getClient() != null ?
                projet.getClient().getNom() :
                (dto.getDestinataire() != null ? dto.getDestinataire() : "Client non spécifié");

        String numeroExpedition = generateNumeroExpedition();

        Expedition expedition = new Expedition();
        expedition.setNumeroExpedition(numeroExpedition);
        expedition.setProjet(projet);

        BonCommande bonCommande = null;
        if (dto.getBonCommandeId() != null) {
            bonCommande = bonCommandeRepository.findById(dto.getBonCommandeId())
                    .orElseThrow(() -> new RessourceNotFoundException("Bon de commande non trouvé"));
            expedition.setBonCommande(bonCommande);
        }

        expedition.setDateExpedition(dto.getDateExpedition() != null ?
                dto.getDateExpedition() : LocalDateTime.now());
        expedition.setTransporteur(dto.getTransporteur());
        expedition.setNumeroSuivi(dto.getNumeroSuivi());
        expedition.setDateLivraisonPrevue(dto.getDateLivraisonPrevue());
        expedition.setDestinataire(destinataire); // FIXED: Auto-set from client
        expedition.setAdresseLivraison(dto.getAdresseLivraison());
        expedition.setNotes(dto.getNotes());
        expedition.setStatut(StatutExpedition.EN_PREPARATION);
        // FIXED: Using currentUser parameter
        expedition.setCreePar(currentUser);

        expedition = expeditionRepository.save(expedition);

        // FIXED: Simplified ligne creation - removed the problematic code
        if (dto.getLignes() != null && !dto.getLignes().isEmpty()) {
            List<LigneExpedition> lignes = new ArrayList<>();
            for (LigneExpeditionDto ligneDto : dto.getLignes()) {
                LigneExpedition ligne = new LigneExpedition();
                ligne.setExpedition(expedition);

                // Use manual entry for now - the frontend will auto-populate from purchase order
                ligne.setReference(ligneDto.getReference());
                ligne.setDesignation(ligneDto.getDesignation());
                ligne.setQuantiteExpediee(ligneDto.getQuantiteExpediee());
                ligne.setNumeroSerie(ligneDto.getNumeroSerie());
                ligne.setNumeroLot(ligneDto.getNumeroLot());
                lignes.add(ligne);
            }
            expedition.setLignes(lignes);
        }

        expedition = expeditionRepository.save(expedition);

        // Mettre à jour le jalon Expédition
        updateJalonExpedition(projet);

        // Ajouter à l'historique - FIXED: Using currentUser parameter
        historiqueService.ajouterHistorique(projet, TypeAction.EXPEDITION,
                "Création de l'expédition " + numeroExpedition,
                currentUser, null, "Transporteur: " + dto.getTransporteur());

        // Notifier le chef de projet - FIXED: Using currentUser parameter
        if (projet.getChefProjet() != null && !projet.getChefProjet().getId().equals(currentUser.getId())) {
            notificationService.creerNotification(projet.getChefProjet(),
                    "Nouvelle expédition",
                    "Une expédition a été créée pour le projet " + projet.getReferenceProjet(),
                    TypeNotification.EXPEDITION_CREEE, projet);
        }

        return convertToDto(expedition);
    }
    // ... rest of the methods remain the same (uploadShippingDocuments, updateStatutExpedition, etc.)

    public ExpeditionDto uploadShippingDocuments(Long expeditionId, List<MultipartFile> files, User user)
            throws IOException {
        Expedition expedition = expeditionRepository.findById(expeditionId)
                .orElseThrow(() -> new RessourceNotFoundException("Expédition non trouvée"));

        List<DocumentExpedition> documents = new ArrayList<>();

        for (MultipartFile file : files) {
            if (!file.isEmpty()) {
                String fileName = UUID.randomUUID().toString() + "_" + file.getOriginalFilename();
                Path filePath = Paths.get(uploadDir + fileName);

                // Créer le répertoire si nécessaire
                Files.createDirectories(filePath.getParent());
                Files.write(filePath, file.getBytes());

                DocumentExpedition document = new DocumentExpedition();
                document.setExpedition(expedition);
                document.setNomFichier(file.getOriginalFilename());
                document.setCheminFichier(filePath.toString());
                document.setTaille(file.getSize());
                document.setUploadePar(user);

                // Déterminer le type de document
                String originalFileName = file.getOriginalFilename().toLowerCase();
                if (originalFileName.contains("bl") || originalFileName.contains("livraison")) {
                    document.setType(TypeDocumentExpedition.BON_LIVRAISON);
                } else if (originalFileName.contains("transport")) {
                    document.setType(TypeDocumentExpedition.BORDEREAU_TRANSPORT);
                } else if (originalFileName.contains("facture")) {
                    document.setType(TypeDocumentExpedition.FACTURE);
                } else {
                    document.setType(TypeDocumentExpedition.AUTRE);
                }

                documents.add(document);
            }
        }

        expedition.getDocuments().addAll(documents);
        expedition = expeditionRepository.save(expedition);

        return convertToDto(expedition);
    }

    public ExpeditionDto updateStatutExpedition(Long id, StatutExpedition nouveauStatut, User user) {
        Expedition expedition = expeditionRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Expédition non trouvée"));

        StatutExpedition ancienStatut = expedition.getStatut();
        expedition.setStatut(nouveauStatut);

        if (nouveauStatut == StatutExpedition.LIVREE) {
            expedition.setDateLivraisonReelle(LocalDateTime.now());
            expedition.setValidePar(user);
            expedition.setDateValidation(LocalDateTime.now());
        }

        expedition = expeditionRepository.save(expedition);

        // Ajouter à l'historique
        historiqueService.ajouterHistorique(expedition.getProjet(), TypeAction.CHANGEMENT_STATUT,
                "Changement de statut de l'expédition " + expedition.getNumeroExpedition(),
                user, ancienStatut.toString(), nouveauStatut.toString());

        return convertToDto(expedition);
    }

    public List<ExpeditionDto> getExpeditionsByProjet(Long projetId) {
        return expeditionRepository.findByProjetId(projetId).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public ExpeditionDto getExpedition(Long id) {
        Expedition expedition = expeditionRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Expédition non trouvée"));
        return convertToDto(expedition);
    }

    public List<ExpeditionDto> getExpeditionsEnRetard() {
        return expeditionRepository.findExpeditionsEnRetard(LocalDateTime.now()).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    private void updateJalonExpedition(Projet projet) {
        jalonRepository.findByProjetIdAndType(projet.getId(), TypeJalon.EXPEDITION)
                .ifPresent(jalon -> {
                    if (jalon.getStatut() == StatutJalon.NON_DEMARRE) {
                        jalon.setStatut(StatutJalon.EN_COURS);
                        jalon.setDateDebut(LocalDateTime.now());
                        jalonRepository.save(jalon);
                    }
                });
    }

    private String generateNumeroExpedition() {
        String prefix = "EXP-" + LocalDateTime.now().getYear() + "-";
        String suffix = UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        return prefix + suffix;
    }

    private ExpeditionDto convertToDto(Expedition expedition) {
        ExpeditionDto dto = new ExpeditionDto();
        dto.setId(expedition.getId());
        dto.setNumeroExpedition(expedition.getNumeroExpedition());
        dto.setProjetId(expedition.getProjet().getId());
        dto.setProjetReference(expedition.getProjet().getReferenceProjet());

        if (expedition.getBonCommande() != null) {
            dto.setBonCommandeId(expedition.getBonCommande().getId());
            dto.setBonCommandeNumero(expedition.getBonCommande().getNumeroBon());
        }

        dto.setDateExpedition(expedition.getDateExpedition());
        dto.setTransporteur(expedition.getTransporteur());
        dto.setNumeroSuivi(expedition.getNumeroSuivi());
        dto.setDateLivraisonPrevue(expedition.getDateLivraisonPrevue());
        dto.setDateLivraisonReelle(expedition.getDateLivraisonReelle());
        dto.setStatut(expedition.getStatut());
        dto.setDestinataire(expedition.getDestinataire());
        dto.setAdresseLivraison(expedition.getAdresseLivraison());
        dto.setNotes(expedition.getNotes());
        dto.setDateCreation(expedition.getDateCreation());
        dto.setDateValidation(expedition.getDateValidation());

        if (expedition.getCreePar() != null) {
            dto.setCreeParNom(expedition.getCreePar().getFirstname() + " " +
                    expedition.getCreePar().getLastname());
        }

        if (expedition.getValidePar() != null) {
            dto.setValideParNom(expedition.getValidePar().getFirstname() + " " +
                    expedition.getValidePar().getLastname());
        }

        // Convertir les documents
        if (expedition.getDocuments() != null) {
            dto.setDocuments(expedition.getDocuments().stream()
                    .map(this::convertDocumentToDto)
                    .collect(Collectors.toList()));
        }

        // Convertir les lignes
        if (expedition.getLignes() != null) {
            dto.setLignes(expedition.getLignes().stream()
                    .map(this::convertLigneToDto)
                    .collect(Collectors.toList()));
        }

        return dto;
    }

    private DocumentExpeditionDto convertDocumentToDto(DocumentExpedition doc) {
        DocumentExpeditionDto dto = new DocumentExpeditionDto();
        dto.setId(doc.getId());
        dto.setExpeditionId(doc.getExpedition().getId());
        dto.setType(doc.getType());
        dto.setNomFichier(doc.getNomFichier());
        dto.setTaille(doc.getTaille());
        dto.setDateUpload(doc.getDateUpload());

        if (doc.getUploadePar() != null) {
            dto.setUploadeParNom(doc.getUploadePar().getFirstname() + " " +
                    doc.getUploadePar().getLastname());
        }

        return dto;
    }

    private LigneExpeditionDto convertLigneToDto(LigneExpedition ligne) {
        LigneExpeditionDto dto = new LigneExpeditionDto();
        dto.setId(ligne.getId());

        if (ligne.getNomenclature() != null) {
            dto.setNomenclatureId(ligne.getNomenclature().getId());
        }

        dto.setReference(ligne.getReference());
        dto.setDesignation(ligne.getDesignation());
        dto.setQuantiteExpediee(ligne.getQuantiteExpediee());
        dto.setNumeroSerie(ligne.getNumeroSerie());
        dto.setNumeroLot(ligne.getNumeroLot());

        return dto;
    }

    public List<ExpeditionDto> getAllExpeditions() {
        List<Expedition> expeditions = expeditionRepository.findAll();
        return expeditions.stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public void deleteExpedition(Long id) {
        Expedition expedition = expeditionRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Expédition non trouvée"));

        if (expedition.getStatut() == StatutExpedition.LIVREE) {
            throw new RuntimeException("Impossible de supprimer une expédition déjà livrée");
        }

        expeditionRepository.deleteById(id);
    }
}