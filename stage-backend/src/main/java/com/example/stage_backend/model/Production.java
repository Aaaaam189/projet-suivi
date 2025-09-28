package com.example.stage_backend.model;

import jakarta.persistence.*;
import lombok.Data;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;

@Entity
@Table(name = "productions")
@Data
public class Production {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "projet_id", nullable = false, unique = true)
    private Projet projet;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatutProduction statut = StatutProduction.NON_DEMARRE;

    private LocalDateTime dateLancement;
    private LocalDateTime dateFinPrevue;
    private LocalDateTime dateFinReelle;

    private Integer progressionPourcentage = 0;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "lance_par_id")
    private User lancePar;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "valide_par_id")
    private User validePar;

    private String notes;
    private String ligneProduction;
    private String responsableProduction;

    @CreationTimestamp
    private LocalDateTime dateCreation;

    private LocalDateTime dateModification;
}
