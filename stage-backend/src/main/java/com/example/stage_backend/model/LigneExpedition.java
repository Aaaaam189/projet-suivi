package com.example.stage_backend.model;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "lignes_expedition")
@Data
public class LigneExpedition {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "expedition_id", nullable = false)
    private Expedition expedition;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "nomenclature_id")
    private Nomenclature nomenclature;

    private String reference;
    private String designation;
    private Integer quantiteExpediee;
    private String numeroSerie;
    private String numeroLot;
}