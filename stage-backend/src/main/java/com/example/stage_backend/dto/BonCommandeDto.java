package com.example.stage_backend.dto;

import com.example.stage_backend.model.StatutBonCommande;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BonCommandeDto {
    private Long id;
    private String numeroBon;
    private Long projetId;
    private String projetReference;
    private Long fournisseurId;
    private String fournisseurNom;
    private LocalDateTime dateCreation;
    private LocalDate dateCommande;
    private LocalDate dateLivraisonPrevue;
    private BigDecimal montantTotal;
    private StatutBonCommande statut;
    private List<LigneBonCommandeDto> lignes;
    private String notes;
    private String fichierPdf;
    private String creeParNom;
}

