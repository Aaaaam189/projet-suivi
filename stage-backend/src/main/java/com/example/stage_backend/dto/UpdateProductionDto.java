package com.example.stage_backend.dto;

import com.example.stage_backend.model.StatutProduction;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class UpdateProductionDto {
    private StatutProduction statut;
    private Integer progressionPourcentage;
    private LocalDateTime dateFinPrevue;
    private String notes;
    private String ligneProduction;
    private String responsableProduction;
}