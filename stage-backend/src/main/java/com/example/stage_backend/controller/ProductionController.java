package com.example.stage_backend.controller;

import com.example.stage_backend.dto.ProductionDto;
import com.example.stage_backend.dto.UpdateProductionDto;
import com.example.stage_backend.model.StatutProduction;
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
@RequestMapping("/api/productions")
@CrossOrigin(origins = "http://localhost:3000")
public class ProductionController {

    @Autowired
    private ProductionService productionService;

    @PostMapping("/projet/{projetId}/start")
    @PreAuthorize("hasAnyRole('ROLE_RESPONSABLE_PRODUCTION', 'ROLE_ADMIN')")
    public ResponseEntity<ProductionDto> startProduction(
            @PathVariable Long projetId,
            @RequestBody(required = false) UpdateProductionDto dto,
            Authentication authentication) {

        System.out.println("=== START PRODUCTION REQUEST ===");
        System.out.println("Project ID: " + projetId);
        System.out.println("DTO: " + dto);

        // If DTO is null, create a default one
        if (dto == null) {
            System.out.println("DTO is null, creating default");
            dto = new UpdateProductionDto();
        }

        System.out.println("Using DTO: " + dto);
        System.out.println("===============================");

        User currentUser = (User) authentication.getPrincipal();
        ProductionDto production = productionService.startProduction(projetId, dto, currentUser);
        return new ResponseEntity<>(production, HttpStatus.CREATED);
    }

    @PutMapping("/projet/{projetId}/status")
    @PreAuthorize("hasAnyRole('ROLE_RESPONSABLE_PRODUCTION', 'ROLE_ADMIN')")
    public ResponseEntity<ProductionDto> updateProductionStatus(
            @PathVariable Long projetId,
            @RequestBody UpdateProductionDto dto,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        ProductionDto production = productionService.updateProductionStatus(projetId, dto, currentUser);
        return ResponseEntity.ok(production);
    }

    // New endpoint for simple status update (checkbox interface)
    @PutMapping("/projet/{projetId}/statut-simple")
    @PreAuthorize("hasAnyRole('ROLE_RESPONSABLE_PRODUCTION', 'ROLE_ADMIN')")
    public ResponseEntity<ProductionDto> updateProductionStatutSimple(
            @PathVariable Long projetId,
            @RequestParam StatutProduction statut,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        ProductionDto production = productionService.updateProductionStatutSimple(projetId, statut, currentUser);
        return ResponseEntity.ok(production);
    }

    // New endpoint to mark production as having problems
    @PutMapping("/projet/{projetId}/probleme")
    @PreAuthorize("hasAnyRole('ROLE_RESPONSABLE_PRODUCTION', 'ROLE_ADMIN')")
    public ResponseEntity<ProductionDto> markAsProblem(
            @PathVariable Long projetId,
            @RequestParam String description,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        ProductionDto production = productionService.markAsProblem(projetId, description, currentUser);
        return ResponseEntity.ok(production);
    }

    @GetMapping("/projet/{projetId}")
    @PreAuthorize("@productionService.canUserViewProduction(#projetId, authentication.principal)")
    public ResponseEntity<ProductionDto> getProductionByProjet(@PathVariable Long projetId, Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        ProductionDto production = productionService.getProductionByProjet(projetId, currentUser);
        return ResponseEntity.ok(production);
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<ProductionDto>> getAllProductions(Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        return ResponseEntity.ok(productionService.getAllProductionsForUser(currentUser));
    }

    @GetMapping("/en-cours")
    @PreAuthorize("hasAnyRole('ROLE_RESPONSABLE_PRODUCTION', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<List<ProductionDto>> getProductionsEnCours(Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        return ResponseEntity.ok(productionService.getProductionsEnCoursForUser(currentUser));
    }

    @GetMapping("/termines")
    @PreAuthorize("hasAnyRole('ROLE_RESPONSABLE_PRODUCTION', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<List<ProductionDto>> getProductionsTermines(Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        return ResponseEntity.ok(productionService.getProductionsTerminesForUser(currentUser));
    }

    @GetMapping("/problemes")
    @PreAuthorize("hasAnyRole('ROLE_RESPONSABLE_PRODUCTION', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<List<ProductionDto>> getProductionsAvecProblemes(Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        return ResponseEntity.ok(productionService.getProductionsAvecProblemesForUser(currentUser));
    }

    @GetMapping("/en-retard")
    @PreAuthorize("hasAnyRole('ROLE_RESPONSABLE_PRODUCTION', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<List<ProductionDto>> getProductionsEnRetard(Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        return ResponseEntity.ok(productionService.getProductionsEnRetardForUser(currentUser));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ROLE_ADMIN')")
    public ResponseEntity<Void> deleteProduction(@PathVariable Long id) {
        productionService.deleteProduction(id);
        return ResponseEntity.noContent().build();
    }

}