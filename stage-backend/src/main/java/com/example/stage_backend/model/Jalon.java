package com.example.stage_backend.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;

@Entity
@Table(name = "jalons")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Jalon {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "projet_id", nullable = false)
    private Projet projet;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TypeJalon type;

    @Column(nullable = false)
    private String nom;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false)
    private Integer ordre;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatutJalon statut = StatutJalon.NON_DEMARRE;

    @CreationTimestamp
    private LocalDateTime dateCreation;

    private LocalDateTime dateDebut;
    private LocalDateTime dateFin;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "valide_par_id")
    private User validePar;

    private LocalDateTime dateValidation;

    @Column(columnDefinition = "TEXT")
    private String commentaires;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_user_id")
    private User assignedUser;

    private LocalDateTime assignedDate;
    private LocalDateTime dueDate;

    @Enumerated(EnumType.STRING)
    private StatutJalon previousStatut;

    @Column(columnDefinition = "TEXT")
    private String validationComment;

    private LocalDateTime soumisValidationDate;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "soumis_par_id")
    private User soumisPar;
}

// Enums for Jalon


