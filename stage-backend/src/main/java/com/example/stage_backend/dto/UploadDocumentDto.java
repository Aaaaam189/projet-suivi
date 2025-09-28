package com.example.stage_backend.dto;

import com.example.stage_backend.model.TypeDocument;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UploadDocumentDto {
    private Long projetId;
    private String nom;
    private String description;
    private TypeDocument type;
    private Long jalonId;
}