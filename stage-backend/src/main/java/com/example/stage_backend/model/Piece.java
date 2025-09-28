package com.example.stage_backend.model;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;

@Entity
@Table(name = "pieces")
@Data
public class Piece {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "nomenclature_id", nullable = false)
    private Nomenclature nomenclature;

    @Column(nullable = false)
    private String reference;

    @Column(nullable = false)
    private String designation;

    @Column(nullable = false)
    private Integer quantite;

    private String fournisseur;

    @Column(name = "prix_unitaire")
    private BigDecimal prixUnitaire;

    @Enumerated(EnumType.STRING)
    private StatutPiece statut = StatutPiece.A_COMMANDER;

    public enum StatutPiece {
        A_COMMANDER, COMMANDE, RECU
    }
}