package com.example.stage_backend.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "lignes_reception")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class LigneReception {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reception_id", nullable = false)
    private Reception reception;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ligne_bon_commande_id", nullable = false)
    private LigneBonCommande ligneBonCommande;

    private Integer quantiteRecue;
    private Integer quantiteConforme;

    @Column(columnDefinition = "TEXT")
    private String remarques;

    @Enumerated(EnumType.STRING)
    private StatutLigneReception statut = StatutLigneReception.CONFORME;
}

