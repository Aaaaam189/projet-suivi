package com.example.stage_backend.controller;

import com.example.stage_backend.dto.CreateReceptionDto;
import com.example.stage_backend.dto.ReceptionDto;
import com.example.stage_backend.model.User;
import com.example.stage_backend.service.ReceptionService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/receptions")
@CrossOrigin(origins = "http://localhost:3000")
public class ReceptionController {

    @Autowired
    private ReceptionService receptionService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ROLE_ACHETEUR', 'ROLE_LOGISTIQUE', 'ROLE_ADMIN')")
    public ResponseEntity<ReceptionDto> createReception(@RequestBody CreateReceptionDto dto,
                                                        Authentication authentication) {
        // Cast the principal to User since that's what your JWT filter provides
        User currentUser = (User) authentication.getPrincipal();

        // Pass the User object directly to the service
        ReceptionDto reception = receptionService.createReceptionWithUser(dto, currentUser);
        return new ResponseEntity<>(reception, HttpStatus.CREATED);
    }

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<ReceptionDto>> getAllReceptions() {
        List<ReceptionDto> receptions = receptionService.getAllReceptions();
        return ResponseEntity.ok(receptions);
    }

    @GetMapping("/bon-commande/{bonCommandeId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<ReceptionDto>> getReceptionsByBonCommande(@PathVariable Long bonCommandeId) {
        List<ReceptionDto> receptions = receptionService.getReceptionsByBonCommande(bonCommandeId);
        return ResponseEntity.ok(receptions);
    }

    @GetMapping("/projet/{projetId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<ReceptionDto>> getReceptionsByProjet(@PathVariable Long projetId) {
        List<ReceptionDto> receptions = receptionService.getReceptionsByProjet(projetId);
        return ResponseEntity.ok(receptions);
    }

    @PutMapping("/{id}/valider")
    @PreAuthorize("hasAnyRole('ROLE_ACHETEUR', 'ROLE_LOGISTIQUE', 'ROLE_ADMIN')")
    public ResponseEntity<ReceptionDto> validerReception(@PathVariable Long id,
                                                         Authentication authentication) {
        ReceptionDto reception = receptionService.validerReception(id, authentication.getName());
        return ResponseEntity.ok(reception);
    }
}
