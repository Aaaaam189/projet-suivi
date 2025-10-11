package com.example.stage_backend.dto;

import com.example.stage_backend.model.StatutReception;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReceptionDto {
    private Long id;
    private String numeroReception;
    private Long bonCommandeId;
    private String numeroBonCommande;
    private Long projetId;
    private String projetReference;
    private LocalDateTime dateReception;
    private String numeroBonLivraison;
    private List<LigneReceptionDto> lignes;
    private String receptionneParNom;
    private String commentaires;
    private StatutReception statut;
}
