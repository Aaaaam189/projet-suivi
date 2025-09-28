package com.example.stage_backend.controller;

import com.example.stage_backend.dto.JalonDto;
import com.example.stage_backend.dto.ValidationJalonDto;
import com.example.stage_backend.service.JalonService;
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

    @GetMapping("/{projetId}/jalons")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<JalonDto>> getJalonsByProjet(@PathVariable Long projetId) {
        List<JalonDto> jalons = jalonService.getJalonsByProjet(projetId);
        return ResponseEntity.ok(jalons);
    }

    @GetMapping("/jalons/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<JalonDto> getJalon(@PathVariable Long id) {
        JalonDto jalon = jalonService.getJalon(id);
        return ResponseEntity.ok(jalon);
    }

    @PutMapping("/jalons/{id}")
    @PreAuthorize("hasAnyRole('ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<JalonDto> updateJalon(@PathVariable Long id,
                                                @RequestBody JalonDto dto,
                                                Authentication authentication) {
        JalonDto jalon = jalonService.updateJalon(id, dto, authentication.getName());
        return ResponseEntity.ok(jalon);
    }

    @PostMapping("/jalons/{id}/valider")
    @PreAuthorize("hasAnyRole('ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<JalonDto> validerJalon(@PathVariable Long id,
                                                 @RequestBody ValidationJalonDto validationDto,
                                                 Authentication authentication) {
        JalonDto jalon = jalonService.validerJalon(id, validationDto, authentication.getName());
        return ResponseEntity.ok(jalon);
    }

    @GetMapping("/jalons/a-valider")
    @PreAuthorize("hasAnyRole('ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<List<JalonDto>> getJalonsAValider(Authentication authentication) {
        List<JalonDto> jalons = jalonService.getJalonsAValider(authentication.getName());
        return ResponseEntity.ok(jalons);
    }
}