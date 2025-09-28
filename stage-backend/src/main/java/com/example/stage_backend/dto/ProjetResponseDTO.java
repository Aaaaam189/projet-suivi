package com.example.stage_backend.dto;

import lombok.Data;

import java.time.LocalDate;
import java.util.List;

@Data
public class ProjetResponseDTO {
    private Long id;
    private String reference;
    private String titre;
    private String clientNom;
    private String statut;
    private String priorite;
    private Integer jalonActuel;
    private String jalonActuelNom;
    private Integer pourcentageAvancement;
    private LocalDate dateLivraison;
    private List<JalonDto> jalons;
}

