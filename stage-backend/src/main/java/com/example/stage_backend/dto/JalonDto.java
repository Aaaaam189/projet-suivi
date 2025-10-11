package com.example.stage_backend.dto;

import com.example.stage_backend.model.StatutJalon;
import com.example.stage_backend.model.TypeJalon;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class JalonDto {
    private Long id;
    private Long projetId;
    private TypeJalon type;
    private String nom;
    private String description;
    private Integer ordre;
    private StatutJalon statut;
    private LocalDateTime dateDebut;
    private LocalDateTime dateFin;
    private LocalDateTime dateValidation;
    private String valideParNom;
    private String commentaires;
    private Long assignedUserId;
    private String assignedUserName;
    private LocalDateTime assignedDate;
    private LocalDateTime dueDate;
    private LocalDateTime soumisValidationDate;
    private String soumisParNom;
    private String validationComment;
}