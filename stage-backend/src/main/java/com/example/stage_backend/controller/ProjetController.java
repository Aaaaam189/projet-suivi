package com.example.stage_backend.controller;

import com.example.stage_backend.dto.*;
import com.example.stage_backend.model.User;
import com.example.stage_backend.model.TypeJalon;
import com.example.stage_backend.model.StatutJalon;
import com.example.stage_backend.repository.UserRepository;
import com.example.stage_backend.service.ProjetService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.HashMap;

@RestController
@RequestMapping("/api/projets")
@CrossOrigin(origins = "http://localhost:3000")
public class ProjetController {

    @Autowired
    private ProjetService projetService;

    @Autowired
    private UserRepository userRepository;

    @PostMapping("/add")
    @PreAuthorize("hasAnyRole('ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<?> createProjet(@RequestBody CreateProjetDto dto, Authentication authentication) {
        try {
            User currentUser = (User) authentication.getPrincipal();
            ProjetDto createdProjet = projetService.createProjetWithUser(dto, currentUser);
            return ResponseEntity.status(HttpStatus.CREATED).body(createdProjet);
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error creating project: " + ex.getMessage());
        }
    }

    // NEW: Assign multiple milestones at once
    @PostMapping("/{projetId}/assign-milestones")
    @PreAuthorize("hasAnyRole('ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<?> assignMilestones(@PathVariable Long projetId,
                                              @RequestBody List<MilestoneAssignmentDto> assignments,
                                              Authentication authentication) {
        try {
            User currentUser = (User) authentication.getPrincipal();
            projetService.assignMilestonesWithUser(projetId, assignments, currentUser);
            return ResponseEntity.ok().body("Milestones assigned successfully");
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error assigning milestones: " + ex.getMessage());
        }
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<ProjetDto> updateProjet(
            @PathVariable Long id,
            @RequestBody ProjetDto dto,
            Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        ProjetDto projet = projetService.updateProjetWithUser(id, dto, currentUser);
        return ResponseEntity.ok(projet);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ROLE_ADMIN')")
    public ResponseEntity<Void> deleteProjet(@PathVariable Long id) {
        projetService.deleteProjet(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<ProjetDto>> getAllProjets(Authentication authentication) {
        System.out.println("=== GET /api/projets ===");
        try {
            User currentUser = (User) authentication.getPrincipal();
            List<ProjetDto> projets = projetService.getProjetsByUserRole(currentUser);
            System.out.println("Found " + projets.size() + " projects for user role: " + currentUser.getRole());

            return ResponseEntity.ok()
                    .header("X-Total-Count", String.valueOf(projets.size()))
                    .header("X-User-Role", currentUser.getRole().toString())
                    .body(projets);
        } catch (Exception ex) {
            System.err.println("Error getting projects: " + ex.getMessage());
            ex.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/{id}")
    @PreAuthorize("@projetService.canUserAccessProject(#id, authentication.principal)")
    public ResponseEntity<ProjetDto> getProjet(@PathVariable Long id, Authentication authentication) {
        System.out.println("=== GET /api/projets/" + id + " ===");
        try {
            User currentUser = (User) authentication.getPrincipal();
            if (!projetService.canUserAccessProject(id, currentUser)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }

            ProjetDto projet = projetService.getProjetWithRoleBasedMilestones(id, currentUser);
            return ResponseEntity.ok(projet);
        } catch (Exception ex) {
            System.err.println("Error getting project: " + ex.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }
    }

    @GetMapping("/{id}/milestone-progress")
    @PreAuthorize("@projetService.canUserAccessProject(#id, authentication.principal)")
    public ResponseEntity<MilestoneProgressDto> getProjectMilestoneProgress(
            @PathVariable Long id,
            Authentication authentication) {
        try {
            User currentUser = (User) authentication.getPrincipal();
            MilestoneProgressDto progress = projetService.getProjectMilestoneProgressForUser(id, currentUser);
            return ResponseEntity.ok(progress);
        } catch (Exception ex) {
            System.err.println("Error getting milestone progress: " + ex.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }
    }

    @GetMapping("/by-milestone")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<ProjetDto>> getProjectsByMilestone(
            @RequestParam TypeJalon milestone,
            @RequestParam(required = false) StatutJalon status,
            Authentication authentication) {
        try {
            User currentUser = (User) authentication.getPrincipal();
            List<ProjetDto> filteredProjects = projetService.getProjectsAtMilestoneForUser(milestone, status, currentUser);
            return ResponseEntity.ok(filteredProjects);
        } catch (Exception ex) {
            System.err.println("Error getting projects by milestone: " + ex.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/milestone-stats")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Object>> getMilestoneStatistics(Authentication authentication) {
        try {
            User currentUser = (User) authentication.getPrincipal();
            Map<String, Object> stats = projetService.getMilestoneStatisticsForUser(currentUser);
            return ResponseEntity.ok(stats);
        } catch (Exception ex) {
            System.err.println("Error getting milestone statistics: " + ex.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/{id}/can-access")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Boolean>> checkProjectAccess(
            @PathVariable Long id,
            Authentication authentication) {
        try {
            User currentUser = (User) authentication.getPrincipal();
            boolean canAccess = projetService.canUserAccessProject(id, currentUser);

            Map<String, Boolean> response = new HashMap<>();
            response.put("canAccess", canAccess);

            return ResponseEntity.ok(response);
        } catch (Exception ex) {
            Map<String, Boolean> response = new HashMap<>();
            response.put("canAccess", false);
            return ResponseEntity.ok(response);
        }
    }
}