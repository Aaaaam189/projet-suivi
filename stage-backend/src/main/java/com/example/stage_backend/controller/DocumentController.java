package com.example.stage_backend.controller;

import com.example.stage_backend.dto.DocumentDto;
import com.example.stage_backend.dto.UploadDocumentDto;
import com.example.stage_backend.model.User;
import com.example.stage_backend.service.DocumentService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/documents")
@CrossOrigin(origins = "http://localhost:3000")
public class DocumentController {

    @Autowired
    private DocumentService documentService;

    @PostMapping("/upload")
    @PreAuthorize("hasAnyRole('ROLE_CHEF_PROJET', 'ROLE_ADMIN')") // 🧑‍💼 Chef de projet - gestion documents
    public ResponseEntity<?> uploadDocument(
            @RequestPart("document") UploadDocumentDto dto,
            @RequestPart("file") MultipartFile file,
            Authentication authentication) {
        try {
            User currentUser = (User) authentication.getPrincipal();
            DocumentDto document = documentService.uploadDocument(dto, file, currentUser);
            return new ResponseEntity<>(document, HttpStatus.CREATED);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Erreur lors de l'upload du fichier"));
        }
    }

    @GetMapping("/projet/{projetId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<DocumentDto>> getDocumentsByProjet(@PathVariable Long projetId) {
        List<DocumentDto> documents = documentService.getDocumentsByProjet(projetId);
        return ResponseEntity.ok(documents);
    }

    @GetMapping("/jalon/{jalonId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<DocumentDto>> getDocumentsByJalon(@PathVariable Long jalonId) {
        List<DocumentDto> documents = documentService.getDocumentsByJalon(jalonId);
        return ResponseEntity.ok(documents);
    }

    @GetMapping("/{id}/download")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Resource> downloadDocument(@PathVariable Long id) {
        try {
            byte[] data = documentService.downloadDocument(id);
            ByteArrayResource resource = new ByteArrayResource(data);
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"document\"")
                    .contentType(MediaType.APPLICATION_OCTET_STREAM)
                    .contentLength(data.length)
                    .body(resource);
        } catch (IOException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ROLE_CHEF_PROJET', 'ROLE_ADMIN')") // 🧑‍💼 Chef de projet - gestion documents
    public ResponseEntity<Void> deleteDocument(@PathVariable Long id, Authentication authentication) {
        try {
            User currentUser = (User) authentication.getPrincipal();
            documentService.deleteDocument(id, currentUser);
            return ResponseEntity.noContent().build();
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/projet/{projetId}/taille-totale")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Long>> getTailleTotaleDocuments(@PathVariable Long projetId) {
        Long taille = documentService.getTailleTotaleDocuments(projetId);
        Map<String, Long> response = new HashMap<>();
        response.put("tailleTotale", taille);
        return ResponseEntity.ok(response);
    }
}