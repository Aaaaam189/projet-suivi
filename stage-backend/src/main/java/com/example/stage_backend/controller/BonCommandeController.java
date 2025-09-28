package com.example.stage_backend.controller;

import com.example.stage_backend.dto.BonCommandeDto;
import com.example.stage_backend.dto.CreateBonCommandeDto;
import com.example.stage_backend.model.StatutBonCommande;
import com.example.stage_backend.model.User;
import com.example.stage_backend.service.BonCommandeService;
import com.example.stage_backend.service.CustomUserDetailsService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.core.io.Resource;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/bons-commande")
@CrossOrigin(origins = "http://localhost:3000")
public class BonCommandeController {

    @Autowired
    private BonCommandeService bonCommandeService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ROLE_ACHETEUR', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<BonCommandeDto> createBonCommande(
            @RequestBody CreateBonCommandeDto dto,
            Authentication authentication) {

        // Since your JWT filter sets User as principal, just cast it directly
        User currentUser = (User) authentication.getPrincipal();

        // Pass the User object directly to the service
        BonCommandeDto bonCommande = bonCommandeService.createBonCommandeWithUser(dto, currentUser);
        return new ResponseEntity<>(bonCommande, HttpStatus.CREATED);
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<BonCommandeDto>> getAllBonsCommande() {
        List<BonCommandeDto> bonsCommande = bonCommandeService.getAllBonsCommande();
        return ResponseEntity.ok(bonsCommande);
    }

    @GetMapping("/projet/{projetId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<BonCommandeDto>> getBonsCommandeByProjet(@PathVariable Long projetId) {
        List<BonCommandeDto> bonsCommande = bonCommandeService.getBonsCommandeByProjet(projetId);
        return ResponseEntity.ok(bonsCommande);
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<BonCommandeDto> getBonCommande(@PathVariable Long id) {
        BonCommandeDto bonCommande = bonCommandeService.getBonCommande(id);
        return ResponseEntity.ok(bonCommande);
    }

    @PutMapping("/{id}/statut")
    @PreAuthorize("hasAnyRole('ROLE_ACHETEUR', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<BonCommandeDto> updateStatutBonCommande(@PathVariable Long id,
                                                                  @RequestParam StatutBonCommande statut,
                                                                  Authentication authentication) {
        BonCommandeDto bonCommande = bonCommandeService.updateStatutBonCommande(id, statut, authentication.getName());
        return ResponseEntity.ok(bonCommande);
    }

    @GetMapping("/en-retard")
    @PreAuthorize("hasAnyRole('ROLE_ACHETEUR', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<List<BonCommandeDto>> getCommandesEnRetard() {
        List<BonCommandeDto> commandes = bonCommandeService.getCommandesEnRetard();
        return ResponseEntity.ok(commandes);
    }


    @PostMapping("/{id}/upload-pdf")
    @PreAuthorize("hasAnyRole('ROLE_ACHETEUR', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<BonCommandeDto> uploadBonCommandePdf(
            @PathVariable Long id,
            @RequestPart("file") MultipartFile file,
            Authentication authentication) {
        try {
            User currentUser = (User) authentication.getPrincipal();
            BonCommandeDto bonCommande = bonCommandeService.uploadBonCommandePdf(id, file, currentUser);
            return ResponseEntity.ok(bonCommande);
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/{id}/download-pdf")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Resource> downloadBonCommandePdf(@PathVariable Long id) {
        try {
            byte[] data = bonCommandeService.downloadBonCommandePdf(id);
            ByteArrayResource resource = new ByteArrayResource(data);

            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"bon_commande_" + id + ".pdf\"")
                    .contentType(MediaType.APPLICATION_PDF)
                    .contentLength(data.length)
                    .body(resource);
        } catch (IOException e) {
            return ResponseEntity.notFound().build();
        }
    }
}