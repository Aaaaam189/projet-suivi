package com.example.stage_backend.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "fournisseurs")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Fournisseur {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nom;

    @Column(unique = true)
    private String codeFournisseur;

    private String adresse;
    private String telephone;
    private String email;
    private String contactCommercial;

    private Integer delaiLivraisonMoyen; // en jours

    @Column(nullable = false)
    private boolean actif = true;

    @OneToMany(mappedBy = "fournisseur")
    private List<BonCommande> bonsCommande = new ArrayList<>();
}