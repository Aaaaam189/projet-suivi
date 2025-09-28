package com.example.stage_backend.dto;

import com.example.stage_backend.model.StatutProduction;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class ProductionDto {
    private Long id;
    private Long projetId;
    private String projetReference;
    private StatutProduction statut;
    private LocalDateTime dateLancement;
    private LocalDateTime dateFinPrevue;
    private LocalDateTime dateFinReelle;
    private Integer progressionPourcentage;
    private String lanceParNom;
    private String valideParNom;
    private String notes;
    private String ligneProduction;
    private String responsableProduction;
    private LocalDateTime dateCreation;
    private LocalDateTime dateModification;
}