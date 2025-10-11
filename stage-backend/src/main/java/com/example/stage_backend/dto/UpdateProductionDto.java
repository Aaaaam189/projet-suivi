package com.example.stage_backend.dto;

import com.example.stage_backend.model.StatutProduction;
import lombok.Data;

@Data
public class UpdateProductionDto {
    private StatutProduction statut;
    private Integer progressionPourcentage;
    private String dateFinPrevue;
    private String notes;

}