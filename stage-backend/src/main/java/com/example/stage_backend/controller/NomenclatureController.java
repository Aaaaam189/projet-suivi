package com.example.stage_backend.controller;

import com.example.stage_backend.dto.NomenclatureDto;
import com.example.stage_backend.model.User;
import com.example.stage_backend.service.NomenclatureService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.util.Collections;
import java.util.List;

@RestController
@RequestMapping("/api/nomenclatures")
@CrossOrigin(origins = "http://localhost:3000")
public class NomenclatureController {

    @Autowired
    private NomenclatureService nomenclatureService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ROLE_ACHETEUR', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<NomenclatureDto> createNomenclature(@RequestBody NomenclatureDto dto,
                                                              Authentication authentication) {
        NomenclatureDto nomenclature = nomenclatureService.createNomenclature(dto, authentication.getName());
        return new ResponseEntity<>(nomenclature, HttpStatus.CREATED);
    }

    @GetMapping("/projet/{projetId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<NomenclatureDto>> getNomenclaturesByProjet(@PathVariable Long projetId) {
        List<NomenclatureDto> nomenclatures = nomenclatureService.getNomenclaturesByProjet(projetId);
        return ResponseEntity.ok(nomenclatures);
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<NomenclatureDto> getNomenclature(@PathVariable Long id) {
        NomenclatureDto nomenclature = nomenclatureService.getNomenclature(id);
        return ResponseEntity.ok(nomenclature);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ROLE_ACHETEUR', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<NomenclatureDto> updateNomenclature(@PathVariable Long id,
                                                              @RequestBody NomenclatureDto dto,
                                                              Authentication authentication) {
        NomenclatureDto nomenclature = nomenclatureService.updateNomenclature(id, dto, authentication.getName());
        return ResponseEntity.ok(nomenclature);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ROLE_ACHETEUR', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<Void> deleteNomenclature(@PathVariable Long id, Authentication authentication) {
        nomenclatureService.deleteNomenclature(id, authentication.getName());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/projet/{projetId}/non-commandees")
    @PreAuthorize("hasAnyRole('ROLE_ACHETEUR', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<List<NomenclatureDto>> getNomenclaturesNonCommandees(@PathVariable Long projetId) {
        List<NomenclatureDto> nomenclatures = nomenclatureService.getNomenclaturesNonCommandees(projetId);
        return ResponseEntity.ok(nomenclatures);
    }


    @PostMapping("/import-excel/{projetId}")
    @PreAuthorize("hasAnyRole('ROLE_ACHETEUR', 'ROLE_CHEF_PROJET', 'ROLE_ADMIN')")
    public ResponseEntity<List<NomenclatureDto>> importFromExcel(
            @PathVariable Long projetId,
            @RequestPart("file") MultipartFile file,
            Authentication authentication) {
        try {
            User currentUser = (User) authentication.getPrincipal();
            List<NomenclatureDto> nomenclatures = nomenclatureService.importFromExcel(projetId, file, currentUser);
            return ResponseEntity.ok(nomenclatures);
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.emptyList());
        }
    }
}