package com.example.stage_backend.repository;

import com.example.stage_backend.model.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Repository
public interface ProjetRepository extends JpaRepository<Projet, Long> {
    Optional<Projet> findByReferenceProjet(String reference);

    List<Projet> findByClientId(Long clientId);

    List<Projet> findByChefProjetId(Long chefProjetId);

    List<Projet> findByStatut(StatutProjet statut);

    @Query("SELECT p FROM Projet p WHERE p.client.id = :clientId AND p.statut = :statut")
    List<Projet> findByClientIdAndStatut(@Param("clientId") Long clientId, @Param("statut") StatutProjet statut);

    // ADD THIS METHOD THAT WAS MISSING
    @Query("SELECT p FROM Projet p WHERE p.dateFinPrevue < :date AND p.statut NOT IN ('TERMINE', 'ANNULE')")
    List<Projet> findProjetsEnRetard(@Param("date") LocalDateTime date);

    @Query("SELECT p FROM Projet p WHERE p.dateCreation BETWEEN :dateDebut AND :dateFin")
    List<Projet> findByPeriode(@Param("dateDebut") LocalDateTime dateDebut, @Param("dateFin") LocalDateTime dateFin);

    boolean existsByReferenceProjet(String reference);

    long count();

    long countByStatut(StatutProjet statut);

    @Query("SELECT p.statut, COUNT(p) FROM Projet p GROUP BY p.statut")
    List<Object[]> countGroupedByStatutRaw();

    default Map<StatutProjet, Long> countGroupedByStatut() {
        Map<StatutProjet, Long> map = new HashMap<>();
        for (Object[] row : countGroupedByStatutRaw()) {
            map.put((StatutProjet) row[0], (Long) row[1]);
        }
        return map;
    }

    List<Projet> findTop5ByOrderByDateCreationDesc();
    @Query("SELECT p FROM Projet p WHERE p.statut = 'EN_COURS' AND EXISTS (SELECT bc FROM BonCommande bc WHERE bc.projet = p AND bc.statut IN ('VALIDE', 'ENVOYE'))")
    List<Projet> findProjetsWithActivePurchaseOrders();

    @Query("SELECT p FROM Projet p WHERE EXISTS (SELECT prod FROM Production prod WHERE prod.projet = p AND prod.statut = 'EN_COURS')")
    List<Projet> findProjetsInProduction();

    @Query("SELECT p FROM Projet p WHERE EXISTS (SELECT prod FROM Production prod WHERE prod.projet = p AND prod.statut = 'TERMINE') AND p.statut != 'TERMINE'")
    List<Projet> findProjetsReadyForShipping();

    @Query("SELECT p FROM Projet p WHERE p.chefProjet.id = :userId AND p.statut = :statut")
    List<Projet> findByChefProjetIdAndStatut(@Param("userId") Long userId, @Param("statut") StatutProjet statut);

}