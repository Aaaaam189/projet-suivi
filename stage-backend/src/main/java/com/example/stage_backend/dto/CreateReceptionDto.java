package com.example.stage_backend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateReceptionDto {
    private Long bonCommandeId;
    private Long projetId;
    private String numeroBonLivraison;
    private List<LigneReceptionDto> lignes;
    private String commentaires;
}

