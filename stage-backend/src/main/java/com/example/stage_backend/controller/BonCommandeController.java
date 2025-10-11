package com.example.stage_backend.controller;

import com.example.stage_backend.dto.BonCommandeDto;
import com.example.stage_backend.dto.CreateBonCommandeDto;
import com.example.stage_backend.model.StatutBonCommande;
import com.example.stage_backend.model.User;
import com.example.stage_backend.service.BonCommandeService;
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

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/bons-commande")
@CrossOrigin(origins = "http://localhost:3000")
public class BonCommandeController {

    @Autowired
    private BonCommandeService bonCommandeService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ROLE_ACHETEUR', 'ROLE_ADMIN')") // 🧾 Acheteur - création bons de commande
    public ResponseEntity<BonCommandeDto> createBonCommande(
            @RequestBody CreateBonCommandeDto dto,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        BonCommandeDto bonCommande = bonCommandeService.createBonCommandeWithUser(dto, currentUser);
        return new ResponseEntity<>(bonCommande, HttpStatus.CREATED);
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<BonCommandeDto>> getAllBonsCommande(Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        List<BonCommandeDto> bonsCommande = bonCommandeService.getAllBonsCommandeForUser(currentUser);
        return ResponseEntity.ok(bonsCommande);
    }

    @GetMapping("/projet/{projetId}")
    @PreAuthorize("@bonCommandeService.canUserViewBonsCommande(#projetId, authentication.principal)")
    public ResponseEntity<List<BonCommandeDto>> getBonsCommandeByProjet(@PathVariable Long projetId, Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        List<BonCommandeDto> bonsCommande = bonCommandeService.getBonsCommandeByProjetWithUser(projetId, currentUser);
        return ResponseEntity.ok(bonsCommande);
    }

    @GetMapping("/{id}")
    @PreAuthorize("@bonCommandeService.canUserViewBonCommande(#id, authentication.principal)")
    public ResponseEntity<BonCommandeDto> getBonCommande(@PathVariable Long id, Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        BonCommandeDto bonCommande = bonCommandeService.getBonCommandeWithUser(id, currentUser);
        return ResponseEntity.ok(bonCommande);
    }

    @PutMapping("/{id}/statut")
    @PreAuthorize("hasAnyRole('ROLE_ACHETEUR', 'ROLE_ADMIN')") // 🧾 Acheteur - gestion des bons de commande
    public ResponseEntity<BonCommandeDto> updateStatutBonCommande(@PathVariable Long id,
                                                                  @RequestParam StatutBonCommande statut,
                                                                  Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        BonCommandeDto bonCommande = bonCommandeService.updateStatutBonCommande(id, statut, currentUser);
        return ResponseEntity.ok(bonCommande);
    }

    @GetMapping("/en-retard")
    @PreAuthorize("hasAnyRole('ROLE_ACHETEUR', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN')") // 🧾 Acheteur - suivi des achats
    public ResponseEntity<List<BonCommandeDto>> getCommandesEnRetard(Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        List<BonCommandeDto> commandes = bonCommandeService.getCommandesEnRetardForUser(currentUser);
        return ResponseEntity.ok(commandes);
    }

    @PostMapping("/{id}/upload-pdf")
    @PreAuthorize("hasAnyRole('ROLE_ACHETEUR', 'ROLE_ADMIN')") // 🧾 Acheteur - gestion documents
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
    @PreAuthorize("@bonCommandeService.canUserViewBonCommande(#id, authentication.principal)")
    public ResponseEntity<Resource> downloadBonCommandePdf(@PathVariable Long id, Authentication authentication) {
        try {
            User currentUser = (User) authentication.getPrincipal();
            byte[] data = bonCommandeService.downloadBonCommandePdfWithUser(id, currentUser);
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

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ROLE_ADMIN')") // 👨‍💼 Administrateur - suppression
    public ResponseEntity<Void> deleteBonCommande(@PathVariable Long id) {
        bonCommandeService.deleteBonCommande(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/projet/{projetId}/reception")
    @PreAuthorize("hasAnyRole('ROLE_ADMIN', 'ROLE_LOGISTIQUE')")
    public ResponseEntity<List<BonCommandeDto>> getBonsCommandeForReception(@PathVariable Long projetId) {
        List<BonCommandeDto> bonsCommande = bonCommandeService.getBonsCommandeByProjet(projetId);
        return ResponseEntity.ok(bonsCommande);
    }

    @GetMapping("/projet/{projetId}/expedition")
    @PreAuthorize("hasAnyRole('ROLE_ADMIN', 'ROLE_LOGISTIQUE')")
    public ResponseEntity<List<BonCommandeDto>> getBonsCommandeForExpedition(@PathVariable Long projetId) {
        List<BonCommandeDto> bonsCommande = bonCommandeService.getBonsCommandeByProjet(projetId);
        return ResponseEntity.ok(bonsCommande);
    }
}