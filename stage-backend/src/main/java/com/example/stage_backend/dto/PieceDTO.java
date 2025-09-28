package com.example.stage_backend.dto;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class PieceDTO {
    private String reference;
    private String designation;
    private Integer quantite;
    private String fournisseur;
    private BigDecimal prixUnitaire;
    private BigDecimal prixTotal;
    private String statut;
}