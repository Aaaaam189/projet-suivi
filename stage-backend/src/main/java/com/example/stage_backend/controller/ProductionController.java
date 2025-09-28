package com.example.stage_backend.controller;

import com.example.stage_backend.dto.ProductionDto;
import com.example.stage_backend.dto.UpdateProductionDto;
import com.example.stage_backend.model.User;
import com.example.stage_backend.service.ProductionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/production")
@CrossOrigin(origins = "http://localhost:3000")
public class ProductionController {

    @Autowired
    private ProductionService productionService;

    @PostMapping("/projet/{projetId}/start")
    @PreAuthorize("hasAnyRole('ROLE_RESPONSABLE_PRODUCTION', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<ProductionDto> startProduction(
            @PathVariable Long projetId,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        ProductionDto production = productionService.startProduction(projetId, currentUser);
        return new ResponseEntity<>(production, HttpStatus.CREATED);
    }

    @PutMapping("/projet/{projetId}/status")
    @PreAuthorize("hasAnyRole('ROLE_RESPONSABLE_PRODUCTION', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<ProductionDto> updateProductionStatus(
            @PathVariable Long projetId,
            @RequestBody UpdateProductionDto dto,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        ProductionDto production = productionService.updateProductionStatus(projetId, dto, currentUser);
        return ResponseEntity.ok(production);
    }

    @GetMapping("/projet/{projetId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ProductionDto> getProductionByProjet(@PathVariable Long projetId) {
        ProductionDto production = productionService.getProductionByProjet(projetId);
        return ResponseEntity.ok(production);
    }

    @GetMapping("/en-cours")
    @PreAuthorize("hasAnyRole('ROLE_RESPONSABLE_PRODUCTION', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<List<ProductionDto>> getProductionsEnCours() {
        List<ProductionDto> productions = productionService.getProductionsEnCours();
        return ResponseEntity.ok(productions);
    }

    @GetMapping("/a-valider")
    @PreAuthorize("hasAnyRole('ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<List<ProductionDto>> getProductionsAValider() {
        List<ProductionDto> productions = productionService.getProductionsAValider();
        return ResponseEntity.ok(productions);
    }
}