package com.example.stage_backend.dto;

import com.example.stage_backend.model.StatutExpedition;
import lombok.Data;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class ExpeditionDto {
    private Long id;
    private String numeroExpedition;
    private Long projetId;
    private String projetReference;
    private Long bonCommandeId;
    private String bonCommandeNumero;
    private LocalDateTime dateExpedition;
    private String transporteur;
    private String numeroSuivi;
    private LocalDateTime dateLivraisonPrevue;
    private LocalDateTime dateLivraisonReelle;
    private StatutExpedition statut;
    private String destinataire;
    private String adresseLivraison;
    private String notes;
    private List<DocumentExpeditionDto> documents;
    private List<LigneExpeditionDto> lignes;
    private String creeParNom;
    private String valideParNom;
    private LocalDateTime dateCreation;
    private LocalDateTime dateValidation;
}