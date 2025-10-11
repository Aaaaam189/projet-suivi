package com.example.stage_backend.repository;

import com.example.stage_backend.model.BonCommande;
import com.example.stage_backend.model.StatutBonCommande;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface BonCommandeRepository extends JpaRepository<BonCommande, Long> {
    Optional<BonCommande> findByNumeroBon(String numeroBon);

    List<BonCommande> findByProjetId(Long projetId);

    List<BonCommande> findByFournisseurId(Long fournisseurId);

    List<BonCommande> findByStatut(StatutBonCommande statut);

    @Query("SELECT bc FROM BonCommande bc WHERE bc.dateLivraisonPrevue < :date AND bc.statut IN ('VALIDE', 'ENVOYE', 'PARTIELLEMENT_RECU')")
    List<BonCommande> findCommandesEnRetard(@Param("date") LocalDate date);

    boolean existsByNumeroBon(String numeroBon);

    List<BonCommande> findByStatutIn(List<StatutBonCommande> statuts);

    @Query("SELECT bc FROM BonCommande bc WHERE bc.projet.chefProjet.id = :chefProjetId")
    List<BonCommande> findByProjetChefProjetId(@Param("chefProjetId") Long chefProjetId);
}
