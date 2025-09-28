package com.example.stage_backend.dto;

import com.example.stage_backend.model.TypeDocument;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class DocumentDto {
    private Long id;
    private Long projetId;
    private String nom;
    private String description;
    private TypeDocument type;
    private String cheminFichier;
    private Long tailleFichier;
    private String mimeType;
    private LocalDateTime dateUpload;
    private String uploadeParNom;
    private Long jalonId;
}