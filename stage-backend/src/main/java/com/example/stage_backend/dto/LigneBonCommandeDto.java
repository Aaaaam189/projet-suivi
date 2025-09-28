package com.example.stage_backend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LigneBonCommandeDto {
    private Long id;
    private Long nomenclatureId;
    private String reference;
    private String designation;
    private Integer quantite;
    private String unite;
    private BigDecimal prixUnitaire;
    private BigDecimal montantLigne;
}