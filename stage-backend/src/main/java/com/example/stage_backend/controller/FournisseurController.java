package com.example.stage_backend.controller;

import com.example.stage_backend.dto.FournisseurDto;
import com.example.stage_backend.service.FournisseurService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/fournisseurs")
@CrossOrigin(origins = "http://localhost:3000")
public class FournisseurController {

    @Autowired
    private FournisseurService fournisseurService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ROLE_ACHETEUR', 'ROLE_ADMIN')")
    public ResponseEntity<FournisseurDto> createFournisseur(@RequestBody FournisseurDto dto) {
        FournisseurDto fournisseur = fournisseurService.createFournisseur(dto);
        return new ResponseEntity<>(fournisseur, HttpStatus.CREATED);
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<FournisseurDto>> getAllFournisseurs() {
        List<FournisseurDto> fournisseurs = fournisseurService.getAllFournisseurs();
        return ResponseEntity.ok(fournisseurs);
    }

    @GetMapping("/actifs")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<FournisseurDto>> getFournisseursActifs() {
        List<FournisseurDto> fournisseurs = fournisseurService.getFournisseursActifs();
        return ResponseEntity.ok(fournisseurs);
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<FournisseurDto> getFournisseur(@PathVariable Long id) {
        FournisseurDto fournisseur = fournisseurService.getFournisseur(id);
        return ResponseEntity.ok(fournisseur);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ROLE_ACHETEUR', 'ROLE_ADMIN')")
    public ResponseEntity<FournisseurDto> updateFournisseur(@PathVariable Long id,
                                                            @RequestBody FournisseurDto dto) {
        FournisseurDto fournisseur = fournisseurService.updateFournisseur(id, dto);
        return ResponseEntity.ok(fournisseur);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ROLE_ADMIN')")
    public ResponseEntity<Void> deleteFournisseur(@PathVariable Long id) {
        fournisseurService.deleteFournisseur(id);
        return ResponseEntity.noContent().build();
    }
}