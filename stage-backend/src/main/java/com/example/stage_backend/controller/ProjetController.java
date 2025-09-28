package com.example.stage_backend.controller;

import com.example.stage_backend.dto.CreateProjetDto;
import com.example.stage_backend.dto.ProjetDto;
import com.example.stage_backend.model.User;
import com.example.stage_backend.repository.UserRepository;
import com.example.stage_backend.service.ProjetService;
import com.example.stage_backend.service.CustomUserDetailsService.CustomUserPrincipal;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/projets")
@CrossOrigin(origins = "http://localhost:3000")
public class ProjetController {

    @Autowired
    private ProjetService projetService;

    @Autowired
    private UserRepository userRepository;

    @RequestMapping(value="/add", method = RequestMethod.OPTIONS)
    public ResponseEntity<Void> options() {
        System.out.println("OPTIONS request for /api/projets/add");
        return ResponseEntity.ok().build();
    }

    @PostMapping("/add")
    public ResponseEntity<?> createProjet(@RequestBody CreateProjetDto dto) {
        try {
            // Get authenticated user
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            String userEmail = null;

            if (authentication != null && authentication.getPrincipal() instanceof UserDetails) {
                // Get the actual user from database using the username from token
                String username = ((UserDetails) authentication.getPrincipal()).getUsername();
                User user = userRepository.findByUsername(username)
                        .orElse(userRepository.findByEmail(username).orElse(null));

                if (user != null) {
                    userEmail = user.getEmail();
                }
            }

            if (userEmail == null) {
                userEmail = "admin@gmail.com"; // fallback
            }

            ProjetDto createdProjet = projetService.createProjet(dto, userEmail);
            return ResponseEntity.status(HttpStatus.CREATED).body(createdProjet);

        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Error creating project: " + ex.getMessage());
        }
    }

    @GetMapping("")
    public ResponseEntity<List<ProjetDto>> getAllProjets(Authentication authentication) {
        System.out.println("=== GET /api/projets ===");
        try {
            User currentUser = (User) authentication.getPrincipal();
            List<ProjetDto> projets = projetService.getProjetsByUserRole(currentUser);
            System.out.println("Found " + projets.size() + " projects for user role: " + currentUser.getRole());
            return ResponseEntity.ok(projets);
        } catch (Exception ex) {
            System.err.println("Error getting projects: " + ex.getMessage());
            ex.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProjetDto> getProjet(@PathVariable Long id) {
        System.out.println("=== GET /api/projets/" + id + " ===");
        try {
            ProjetDto projet = projetService.getProjet(id);
            return ResponseEntity.ok(projet);
        } catch (Exception ex) {
            System.err.println("Error getting project: " + ex.getMessage());
            return ResponseEntity.status(HttpStatus.NOT_FOUND).build();
        }
    }

    @GetMapping("/test")
    public ResponseEntity<String> test() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null) {
            return ResponseEntity.ok("Authenticated as: " + auth.getName() + " with authorities: " + auth.getAuthorities());
        }
        return ResponseEntity.ok("No authentication");
    }


}