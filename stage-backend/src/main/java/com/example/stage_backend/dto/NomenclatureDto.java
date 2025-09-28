package com.example.stage_backend.dto;

import com.example.stage_backend.model.StatutNomenclature;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class NomenclatureDto {
    private Long id;
    private Long projetId;
    private String reference;
    private String designation;
    private Integer quantite;
    private String unite;
    private BigDecimal prixUnitaire;
    private String fournisseurPrevu;
    private String specifications;
    private StatutNomenclature statut;
    private Integer quantiteRecue;
    private Long bonCommandeId;
}