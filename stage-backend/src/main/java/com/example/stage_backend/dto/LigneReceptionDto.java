package com.example.stage_backend.dto;

import com.example.stage_backend.model.StatutLigneReception;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class LigneReceptionDto {
    private Long id;
    private Long ligneBonCommandeId;
    private Integer quantiteRecue;
    private Integer quantiteConforme;
    private String remarques;
    private StatutLigneReception statut;
}