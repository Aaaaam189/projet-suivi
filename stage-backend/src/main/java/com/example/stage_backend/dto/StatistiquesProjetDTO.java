package com.example.stage_backend.dto;

import lombok.Data;

import java.math.BigDecimal;

@Data
public class StatistiquesProjetDTO {
    private Long projetId;
    private String reference;
    private Integer jalonsCompletes;
    private Integer jalonsTotal;
    private Integer pourcentageAvancement;
    private Integer joursRestants;
    private BigDecimal budgetUtilise;
    private BigDecimal budgetTotal;
}