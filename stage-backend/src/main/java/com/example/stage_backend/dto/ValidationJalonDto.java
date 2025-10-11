package com.example.stage_backend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ValidationJalonDto {
    private String commentaires;
    private boolean valide;
    private boolean forceValidation;
}