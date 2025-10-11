package com.example.stage_backend.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;

@Entity
@Table(name = "nomenclatures")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Nomenclature {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "projet_id", nullable = false)
    private Projet projet;

    @Column(nullable = false)
    private String reference;

    @Column(nullable = false)
    private String designation;

    @Column(nullable = false)
    private Integer quantite;

    private String unite;

    @Column(precision = 10, scale = 2)
    private BigDecimal prixUnitaire;

    @Column(name = "fournisseur_prevu")
    private String fournisseurPrevu;

    @Column(columnDefinition = "TEXT")
    private String specifications;

    @Enumerated(EnumType.STRING)
    private StatutNomenclature statut = StatutNomenclature.A_COMMANDER;

    private Integer quantiteRecue = 0;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bon_commande_id")
    private BonCommande bonCommande;
}