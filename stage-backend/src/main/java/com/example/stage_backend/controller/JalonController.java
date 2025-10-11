package com.example.stage_backend.controller;

import com.example.stage_backend.dto.*;
import com.example.stage_backend.model.StatutJalon;
import com.example.stage_backend.model.TypeJalon;
import com.example.stage_backend.model.User;
import com.example.stage_backend.service.JalonService;
import com.example.stage_backend.service.ProjetService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/projets")
@CrossOrigin(origins = "http://localhost:3000")
public class JalonController {

    @Autowired
    private JalonService jalonService;

    @Autowired
    private ProjetService projetService;

    // NEW: Check if user can validate milestone
    @GetMapping("/jalons/{id}/can-validate/{userId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Boolean> canUserValidateMilestone(@PathVariable Long id, @PathVariable Long userId) {
        boolean canValidate = jalonService.canUserValidateMilestone(id, userId);
        return ResponseEntity.ok(canValidate);
    }

    // NEW: Check if previous milestones are validated
    @GetMapping("/jalons/{id}/previous-validated")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Boolean> checkPreviousMilestonesValidated(@PathVariable Long id) {
        boolean previousValidated = jalonService.checkPreviousMilestonesValidated(id);
        return ResponseEntity.ok(previousValidated);
    }

    // NEW: Check if milestone can be started
    @GetMapping("/jalons/{id}/can-start")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Boolean> canStartMilestone(@PathVariable Long id, Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        boolean canStart = jalonService.canStartMilestone(id, currentUser.getId());
        return ResponseEntity.ok(canStart);
    }

    // NEW: Get accessible milestones for user
    @GetMapping("/jalons/user/{userId}/accessible")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<JalonDto>> getUserAccessibleMilestones(@PathVariable Long userId) {
        List<JalonDto> jalons = jalonService.getUserAccessibleMilestones(userId);
        return ResponseEntity.ok(jalons);
    }

    // NEW: Enhanced validation with sequential check
    @PostMapping("/jalons/{id}/validate-sequential")
    @PreAuthorize("hasAnyRole('ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<JalonDto> validerJalonWithSequentialCheck(@PathVariable Long id,
                                                                    @RequestBody ValidationJalonDto validationDto,
                                                                    Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        JalonDto jalon = jalonService.validerJalonWithSequentialCheck(id, validationDto, currentUser);
        return ResponseEntity.ok(jalon);
    }

    // NEW: Enhanced submission with sequential check
    @PostMapping("/jalons/{id}/submit-sequential")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<JalonDto> soumettreValidationWithCheck(@PathVariable Long id,
                                                                 @RequestBody SoumissionValidationDto soumissionDto,
                                                                 Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        JalonDto jalon = jalonService.soumettreValidationWithCheck(id, soumissionDto, currentUser);
        return ResponseEntity.ok(jalon);
    }

    // NEW: Enhanced status update with sequential check
    @PutMapping("/jalons/{id}/statut-with-check")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<JalonDto> updateStatutWithCheck(
            @PathVariable Long id,
            @RequestParam StatutJalon statut,
            Authentication authentication
    ) {
        User currentUser = (User) authentication.getPrincipal();
        JalonDto updated = jalonService.updateJalonStatusWithCheck(id, statut, currentUser);
        return ResponseEntity.ok(updated);
    }

    @GetMapping("/{projetId}/jalons")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<JalonDto>> getJalonsByProjet(@PathVariable Long projetId, Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        List<JalonDto> jalons = jalonService.getJalonsByProjetWithRoleAccess(projetId, currentUser);
        return ResponseEntity.ok(jalons);
    }

    @GetMapping("/jalons/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<JalonDto> getJalon(@PathVariable Long id, Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        JalonDto jalon = jalonService.getJalonWithRoleAccess(id, currentUser);
        return ResponseEntity.ok(jalon);
    }

    @PutMapping("/jalons/{id}")
    @PreAuthorize("hasAnyRole('ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<JalonDto> updateJalon(@PathVariable Long id,
                                                @RequestBody JalonDto dto,
                                                Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        JalonDto jalon = jalonService.updateJalon(id, dto, currentUser);
        return ResponseEntity.ok(jalon);
    }

    // NEW: Submit milestone for validation
    @PostMapping("/jalons/{id}/soumettre-validation")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<JalonDto> soumettreValidation(@PathVariable Long id,
                                                        @RequestBody SoumissionValidationDto soumissionDto,
                                                        Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        JalonDto jalon = jalonService.soumettreValidation(id, soumissionDto, currentUser);
        return ResponseEntity.ok(jalon);
    }

    // UPDATED: Enhanced validation endpoint
    @PostMapping("/jalons/{id}/valider")
    @PreAuthorize("hasAnyRole('ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<JalonDto> validerJalon(@PathVariable Long id,
                                                 @RequestBody ValidationJalonDto validationDto,
                                                 Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        JalonDto jalon = jalonService.validerJalon(id, validationDto, currentUser);
        return ResponseEntity.ok(jalon);
    }

    @PutMapping("/jalons/{id}/statut")
    @PreAuthorize("hasAnyRole('ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<JalonDto> updateStatut(
            @PathVariable Long id,
            @RequestParam StatutJalon statut,
            Authentication authentication
    ) {
        User currentUser = (User) authentication.getPrincipal();
        JalonDto updated = jalonService.updateJalonStatus(id, statut, currentUser);
        return ResponseEntity.ok(updated);
    }

    // NEW: Assign a specific user to a milestone
    @PostMapping("/jalons/{id}/assign")
    @PreAuthorize("hasAnyRole('ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<JalonDto> assignJalon(@PathVariable Long id,
                                                @RequestBody AssignMilestoneDto assignDto,
                                                Authentication authentication) {
        String userEmail = authentication.getName();
        JalonDto jalon = projetService.assignJalon(id, assignDto, userEmail);
        return ResponseEntity.ok(jalon);
    }

    @DeleteMapping("/jalons/{id}")
    @PreAuthorize("hasRole('ROLE_ADMIN')")
    public ResponseEntity<Void> deleteJalon(@PathVariable Long id) {
        jalonService.deleteJalon(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/jalons/a-valider")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<JalonDto>> getJalonsAValider(Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        List<JalonDto> jalons = jalonService.getJalonsAValiderForUser(currentUser);
        return ResponseEntity.ok(jalons);
    }

    // NEW: Get milestones waiting for validation (for Chef de Projet)
    @GetMapping("/jalons/en-validation")
    @PreAuthorize("hasAnyRole('ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<List<JalonDto>> getJalonsEnValidation(Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        List<JalonDto> jalons = jalonService.getJalonsEnValidation(currentUser);
        return ResponseEntity.ok(jalons);
    }

    // NEW: Get milestones assigned to current user
    @GetMapping("/jalons/mes-jalons")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<JalonDto>> getMesJalons(Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        List<JalonDto> jalons = jalonService.getJalonsByAssignedUser(currentUser.getId());
        return ResponseEntity.ok(jalons);
    }
}