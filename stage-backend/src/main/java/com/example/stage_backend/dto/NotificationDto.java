package com.example.stage_backend.dto;

import com.example.stage_backend.model.TypeNotification;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class NotificationDto {
    private Long id;
    private String titre;
    private String message;
    private TypeNotification type;
    private boolean lu;
    private LocalDateTime dateCreation;
    private LocalDateTime dateLecture;
    private Long projetId;
    private String projetReference;
    private String lienAction;
}