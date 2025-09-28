package com.example.stage_backend.dto;

import com.example.stage_backend.model.TypeDocumentExpedition;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class DocumentExpeditionDto {
    private Long id;
    private Long expeditionId;
    private TypeDocumentExpedition type;
    private String nomFichier;
    private Long taille;
    private LocalDateTime dateUpload;
    private String uploadeParNom;
}