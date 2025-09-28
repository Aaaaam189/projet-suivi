package com.example.stage_backend.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class FournisseurDto {
    private Long id;
    private String nom;
    private String codeFournisseur;
    private String adresse;
    private String telephone;
    private String email;
    private String contactCommercial;
    private Integer delaiLivraisonMoyen;
    private boolean actif;
}
