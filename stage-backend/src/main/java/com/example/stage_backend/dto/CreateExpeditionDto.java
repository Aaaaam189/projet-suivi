package com.example.stage_backend.dto;

import lombok.Data;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class CreateExpeditionDto {
    private Long projetId;
    private Long bonCommandeId;
    private LocalDateTime dateExpedition;
    private String transporteur;
    private String numeroSuivi;
    private LocalDateTime dateLivraisonPrevue;
    private String destinataire;
    private String adresseLivraison;
    private String notes;
    private List<LigneExpeditionDto> lignes;
}