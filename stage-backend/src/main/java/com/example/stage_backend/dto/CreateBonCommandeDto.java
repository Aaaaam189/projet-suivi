package com.example.stage_backend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateBonCommandeDto {
    private Long projetId;
    private Long fournisseurId;
    private LocalDate dateCommande;
    private LocalDate dateLivraisonPrevue;
    private List<LigneBonCommandeDto> lignes;
    private String notes;
}
