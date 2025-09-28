package com.example.stage_backend.dto;


import com.example.stage_backend.model.StatutProjet;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProjetDto {
    private Long id;
    private String referenceProjet;
    private String nomProjet;
    private Long clientId;
    private String clientNom;
    private Long chefProjetId;
    private String chefProjetNom;
    private StatutProjet statut;
    private String description;
    private LocalDateTime dateCreation;
    private LocalDateTime dateDebutPrevue;
    private LocalDateTime dateFinPrevue;
    private LocalDateTime dateFinReelle;
    private Integer progressionPourcentage;
    private List<JalonDto> jalons;
    private Integer nombreDocuments;
    private Integer nombreBonsCommande;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getReferenceProjet() {
        return referenceProjet;
    }

    public void setReferenceProjet(String referenceProjet) {
        this.referenceProjet = referenceProjet;
    }

    public String getNomProjet() {
        return nomProjet;
    }

    public void setNomProjet(String nomProjet) {
        this.nomProjet = nomProjet;
    }

    public Long getClientId() {
        return clientId;
    }

    public void setClientId(Long clientId) {
        this.clientId = clientId;
    }

    public String getClientNom() {
        return clientNom;
    }

    public void setClientNom(String clientNom) {
        this.clientNom = clientNom;
    }

    public Long getChefProjetId() {
        return chefProjetId;
    }

    public void setChefProjetId(Long chefProjetId) {
        this.chefProjetId = chefProjetId;
    }

    public String getChefProjetNom() {
        return chefProjetNom;
    }

    public void setChefProjetNom(String chefProjetNom) {
        this.chefProjetNom = chefProjetNom;
    }

    public StatutProjet getStatut() {
        return statut;
    }

    public void setStatut(StatutProjet statut) {
        this.statut = statut;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public LocalDateTime getDateCreation() {
        return dateCreation;
    }

    public void setDateCreation(LocalDateTime dateCreation) {
        this.dateCreation = dateCreation;
    }

    public LocalDateTime getDateDebutPrevue() {
        return dateDebutPrevue;
    }

    public void setDateDebutPrevue(LocalDateTime dateDebutPrevue) {
        this.dateDebutPrevue = dateDebutPrevue;
    }

    public LocalDateTime getDateFinPrevue() {
        return dateFinPrevue;
    }

    public void setDateFinPrevue(LocalDateTime dateFinPrevue) {
        this.dateFinPrevue = dateFinPrevue;
    }

    public LocalDateTime getDateFinReelle() {
        return dateFinReelle;
    }

    public void setDateFinReelle(LocalDateTime dateFinReelle) {
        this.dateFinReelle = dateFinReelle;
    }

    public Integer getProgressionPourcentage() {
        return progressionPourcentage;
    }

    public void setProgressionPourcentage(Integer progressionPourcentage) {
        this.progressionPourcentage = progressionPourcentage;
    }

    public List<JalonDto> getJalons() {
        return jalons;
    }

    public void setJalons(List<JalonDto> jalons) {
        this.jalons = jalons;
    }

    public Integer getNombreDocuments() {
        return nombreDocuments;
    }

    public void setNombreDocuments(Integer nombreDocuments) {
        this.nombreDocuments = nombreDocuments;
    }

    public Integer getNombreBonsCommande() {
        return nombreBonsCommande;
    }

    public void setNombreBonsCommande(Integer nombreBonsCommande) {
        this.nombreBonsCommande = nombreBonsCommande;
    }
}