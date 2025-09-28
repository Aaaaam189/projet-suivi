package com.example.stage_backend.dto;

import lombok.Data;

@Data
public class LigneExpeditionDto {
    private Long id;
    private Long nomenclatureId;
    private String reference;
    private String designation;
    private Integer quantiteExpediee;
    private String numeroSerie;
    private String numeroLot;
}
