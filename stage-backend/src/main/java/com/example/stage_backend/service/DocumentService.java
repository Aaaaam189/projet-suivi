package com.example.stage_backend.service;

import com.example.stage_backend.dto.DocumentDto;
import com.example.stage_backend.dto.UploadDocumentDto;
import com.example.stage_backend.exception.RessourceNotFoundException;
import com.example.stage_backend.model.*;
import com.example.stage_backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional
public class DocumentService {

    @Value("${document.upload.path:uploads/documents}")
    private String uploadPath;

    @Autowired
    private DocumentRepository documentRepository;

    @Autowired
    private ProjetRepository projetRepository;

    @Autowired
    private JalonRepository jalonRepository;

    @Autowired
    private HistoriqueProjetService historiqueService;

    @Autowired
    private NotificationService notificationService;

    public DocumentDto uploadDocument(UploadDocumentDto dto, MultipartFile file, User user) throws IOException {
        // Validate file
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Le fichier est vide ou nul");
        }

        String originalFilename = file.getOriginalFilename();
        if (originalFilename == null || originalFilename.trim().isEmpty()) {
            throw new IllegalArgumentException("Le nom du fichier est invalide");
        }

        Projet projet = projetRepository.findById(dto.getProjetId())
                .orElseThrow(() -> new RessourceNotFoundException("Projet non trouvé"));

        // Créer le répertoire si nécessaire
        Path uploadDir = Paths.get(uploadPath);
        if (!Files.exists(uploadDir)) {
            Files.createDirectories(uploadDir);
        }

        // Générer un nom de fichier unique avec extension
        String extension = getFileExtension(originalFilename);
        String uniqueFilename = UUID.randomUUID().toString() + extension;
        Path filePath = uploadDir.resolve(uniqueFilename);

        // Sauvegarder le fichier
        Files.copy(file.getInputStream(), filePath);

        // Créer l'entité Document
        Document document = new Document();
        document.setProjet(projet);
        document.setNom(dto.getNom() != null ? dto.getNom() : originalFilename);
        document.setDescription(dto.getDescription());
        document.setType(dto.getType());
        document.setCheminFichier(filePath.toString());
        document.setTailleFichier(file.getSize());
        document.setMimeType(file.getContentType());
        document.setUploadePar(user);

        if (dto.getJalonId() != null) {
            Jalon jalon = jalonRepository.findById(dto.getJalonId())
                    .orElseThrow(() -> new RessourceNotFoundException("Jalon non trouvé"));
            document.setJalon(jalon);
        }

        document = documentRepository.save(document);

        // Ajouter à l'historique
        historiqueService.ajouterHistorique(projet, TypeAction.AJOUT_DOCUMENT,
                "Ajout du document : " + document.getNom(), user, null,
                "Type: " + document.getType());

        // Notifier le chef de projet
        if (projet.getChefProjet() != null && !projet.getChefProjet().getId().equals(user.getId())) {
            notificationService.creerNotification(projet.getChefProjet(),
                    "Nouveau document",
                    "Un document a été ajouté au projet " + projet.getReferenceProjet(),
                    TypeNotification.DOCUMENT_AJOUTE, projet);
        }

        return convertToDto(document);
    }

    /**
     * Safely extract file extension from filename
     */
    private String getFileExtension(String filename) {
        if (filename == null || filename.trim().isEmpty()) {
            return "";
        }

        int lastDotIndex = filename.lastIndexOf(".");
        if (lastDotIndex > 0 && lastDotIndex < filename.length() - 1) {
            return filename.substring(lastDotIndex);
        }
        return "";
    }

    public List<DocumentDto> getDocumentsByProjet(Long projetId) {
        return documentRepository.findByProjetIdOrderByDateUploadDesc(projetId).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public List<DocumentDto> getDocumentsByJalon(Long jalonId) {
        return documentRepository.findByJalonId(jalonId).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public byte[] downloadDocument(Long id) throws IOException {
        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Document non trouvé"));

        Path filePath = Paths.get(document.getCheminFichier());
        if (!Files.exists(filePath)) {
            throw new IOException("Le fichier n'existe pas sur le serveur");
        }

        return Files.readAllBytes(filePath);
    }

    public void deleteDocument(Long id, User user) throws IOException {
        Document document = documentRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Document non trouvé"));

        // Supprimer le fichier physique
        Path filePath = Paths.get(document.getCheminFichier());
        Files.deleteIfExists(filePath);

        Projet projet = document.getProjet();
        String nomDocument = document.getNom();

        // Supprimer l'entité
        documentRepository.deleteById(id);

        // Ajouter à l'historique
        historiqueService.ajouterHistorique(projet, TypeAction.MODIFICATION,
                "Suppression du document : " + nomDocument, user, null, null);
    }

    public Long getTailleTotaleDocuments(Long projetId) {
        Long taille = documentRepository.getTailleTotaleDocuments(projetId);
        return taille != null ? taille : 0L;
    }

    private DocumentDto convertToDto(Document document) {
        DocumentDto dto = new DocumentDto();
        dto.setId(document.getId());
        dto.setProjetId(document.getProjet().getId());
        dto.setNom(document.getNom());
        dto.setDescription(document.getDescription());
        dto.setType(document.getType());
        dto.setCheminFichier(document.getCheminFichier());
        dto.setTailleFichier(document.getTailleFichier());
        dto.setMimeType(document.getMimeType());
        dto.setDateUpload(document.getDateUpload());

        if (document.getUploadePar() != null) {
            dto.setUploadeParNom(document.getUploadePar().getFirstname() + " " + document.getUploadePar().getLastname());
        }

        if (document.getJalon() != null) {
            dto.setJalonId(document.getJalon().getId());
        }

        return dto;
    }
}