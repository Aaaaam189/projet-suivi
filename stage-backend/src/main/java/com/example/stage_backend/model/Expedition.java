package com.example.stage_backend.model;

import jakarta.persistence.*;
import lombok.Data;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "expeditions")
@Data
public class Expedition {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String numeroExpedition;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "projet_id", nullable = false)
    private Projet projet;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bon_commande_id")
    private BonCommande bonCommande;

    @Column(nullable = false)
    private LocalDateTime dateExpedition;

    private String transporteur;
    private String numeroSuivi;
    private LocalDateTime dateLivraisonPrevue;
    private LocalDateTime dateLivraisonReelle;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatutExpedition statut = StatutExpedition.EN_PREPARATION;

    private String destinataire;
    private String adresseLivraison;
    private String notes;

    // Documents associés (BL, etc.)
    @OneToMany(mappedBy = "expedition", cascade = CascadeType.ALL)
    private List<DocumentExpedition> documents = new ArrayList<>();

    @OneToMany(mappedBy = "expedition", cascade = CascadeType.ALL)
    private List<LigneExpedition> lignes = new ArrayList<>();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cree_par_id")
    private User creePar;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "valide_par_id")
    private User validePar;

    @CreationTimestamp
    @Column(nullable = false, updatable = false)
    private LocalDateTime dateCreation;

    private LocalDateTime dateValidation;
}