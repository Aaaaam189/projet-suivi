package com.example.stage_backend.controller;

import com.example.stage_backend.dto.*;
import com.example.stage_backend.model.StatutExpedition;
import com.example.stage_backend.model.User;
import com.example.stage_backend.service.ExpeditionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/expeditions")
@CrossOrigin(origins = "http://localhost:3000")
public class ExpeditionController {

    @Autowired
    private ExpeditionService expeditionService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ROLE_LOGISTIQUE', 'ROLE_ADMIN')") // 🚚 Logistique - expédition produits finis
    public ResponseEntity<ExpeditionDto> createExpedition(
            @RequestBody CreateExpeditionDto dto,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        ExpeditionDto expedition = expeditionService.createExpedition(dto, currentUser);
        return new ResponseEntity<>(expedition, HttpStatus.CREATED);
    }

    @PostMapping("/{id}/documents")
    @PreAuthorize("hasAnyRole('ROLE_LOGISTIQUE', 'ROLE_ADMIN')") // 🚚 Logistique - gestion documents expédition
    public ResponseEntity<ExpeditionDto> uploadShippingDocuments(
            @PathVariable Long id,
            @RequestPart("files") List<MultipartFile> files,
            Authentication authentication) {
        try {
            User currentUser = (User) authentication.getPrincipal();
            ExpeditionDto expedition = expeditionService.uploadShippingDocuments(id, files, currentUser);
            return ResponseEntity.ok(expedition);
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @PutMapping("/{id}/statut")
    @PreAuthorize("hasAnyRole('ROLE_LOGISTIQUE', 'ROLE_ADMIN')") // 🚚 Logistique - suivi expédition
    public ResponseEntity<ExpeditionDto> updateStatutExpedition(
            @PathVariable Long id,
            @RequestParam StatutExpedition statut,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        ExpeditionDto expedition = expeditionService.updateStatutExpedition(id, statut, currentUser);
        return ResponseEntity.ok(expedition);
    }

    @GetMapping("/projet/{projetId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<ExpeditionDto>> getExpeditionsByProjet(@PathVariable Long projetId) {
        List<ExpeditionDto> expeditions = expeditionService.getExpeditionsByProjet(projetId);
        return ResponseEntity.ok(expeditions);
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ExpeditionDto> getExpedition(@PathVariable Long id) {
        ExpeditionDto expedition = expeditionService.getExpedition(id);
        return ResponseEntity.ok(expedition);
    }

    @GetMapping("/en-retard")
    @PreAuthorize("hasAnyRole('ROLE_LOGISTIQUE', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN')") // 🚚 Logistique - suivi retards
    public ResponseEntity<List<ExpeditionDto>> getExpeditionsEnRetard() {
        List<ExpeditionDto> expeditions = expeditionService.getExpeditionsEnRetard();
        return ResponseEntity.ok(expeditions);
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<ExpeditionDto>> getAllExpeditions() {
        List<ExpeditionDto> expeditions = expeditionService.getAllExpeditions();
        return ResponseEntity.ok(expeditions);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ROLE_ADMIN')") // 👨‍💼 Administrateur - suppression
    public ResponseEntity<Void> deleteExpedition(@PathVariable Long id) {
        expeditionService.deleteExpedition(id);
        return ResponseEntity.noContent().build();
    }
}