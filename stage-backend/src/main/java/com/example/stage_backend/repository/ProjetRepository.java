package com.example.stage_backend.repository;

import com.example.stage_backend.model.Projet;
import com.example.stage_backend.model.StatutProjet;
import com.example.stage_backend.model.TypeJalon;
import com.example.stage_backend.model.StatutJalon;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.HashMap;
import java.util.Optional;

@Repository
public interface ProjetRepository extends JpaRepository<Projet, Long> {

    // Existing methods
    Optional<Projet> findByReferenceProjet(String reference);

    List<Projet> findByClientId(Long clientId);

    List<Projet> findByChefProjetId(Long chefProjetId);

    List<Projet> findByStatut(StatutProjet statut);

    List<Projet> findByIdIn(List<Long> ids);

    boolean existsByReferenceProjet(String reference);

    long count();

    long countByStatut(StatutProjet statut);

    List<Projet> findTop5ByOrderByDateCreationDesc();

    @Query("SELECT p FROM Projet p WHERE p.client.id = :clientId AND p.statut = :statut")
    List<Projet> findByClientIdAndStatut(@Param("clientId") Long clientId, @Param("statut") StatutProjet statut);

    @Query("SELECT p FROM Projet p WHERE p.dateFinPrevue < :date AND p.statut NOT IN ('TERMINE', 'ANNULE')")
    List<Projet> findProjetsEnRetard(@Param("date") LocalDateTime date);

    @Query("SELECT p FROM Projet p WHERE p.dateCreation BETWEEN :dateDebut AND :dateFin")
    List<Projet> findByPeriode(@Param("dateDebut") LocalDateTime dateDebut, @Param("dateFin") LocalDateTime dateFin);

    @Query("SELECT p.statut, COUNT(p) FROM Projet p GROUP BY p.statut")
    List<Object[]> countGroupedByStatutRaw();

    // New milestone-based queries

    /**
     * Find projects where a specific milestone is at a specific status
     */
    @Query("SELECT DISTINCT p FROM Projet p JOIN p.jalons j WHERE j.type = :milestoneType AND j.statut = :status")
    List<Projet> findByMilestoneStatus(@Param("milestoneType") TypeJalon milestoneType, @Param("status") StatutJalon status);

    /**
     * Find projects ready for a specific role (all previous milestones completed)
     */
    @Query("SELECT DISTINCT p FROM Projet p WHERE EXISTS " +
            "(SELECT j FROM Jalon j WHERE j.projet = p AND j.type = :milestoneType AND j.statut = 'NON_DEMARRE') " +
            "AND NOT EXISTS " +
            "(SELECT j2 FROM Jalon j2 WHERE j2.projet = p AND j2.ordre < " +
            "(SELECT j3.ordre FROM Jalon j3 WHERE j3.projet = p AND j3.type = :milestoneType) " +
            "AND j2.statut NOT IN ('TERMINE', 'VALIDE'))")
    List<Projet> findProjectsReadyForMilestone(@Param("milestoneType") TypeJalon milestoneType);

    /**
     * Find projects currently at a specific milestone
     */
    @Query("SELECT DISTINCT p FROM Projet p JOIN p.jalons j WHERE j.type = :milestoneType AND j.statut = 'EN_COURS'")
    List<Projet> findProjectsAtMilestone(@Param("milestoneType") TypeJalon milestoneType);

    /**
     * Find projects blocked at any milestone
     */
    @Query("SELECT DISTINCT p FROM Projet p JOIN p.jalons j WHERE j.statut = 'BLOQUE'")
    List<Projet> findProjectsWithBlockedMilestones();

    /**
     * Find projects where all milestones up to a certain type are completed
     */
    @Query("SELECT DISTINCT p FROM Projet p WHERE NOT EXISTS " +
            "(SELECT j FROM Jalon j WHERE j.projet = p AND j.ordre <= " +
            "(SELECT j2.ordre FROM Jalon j2 WHERE j2.projet = p AND j2.type = :upToMilestone) " +
            "AND j.statut NOT IN ('TERMINE', 'VALIDE'))")
    List<Projet> findProjectsWithCompletedMilestonesUpTo(@Param("upToMilestone") TypeJalon upToMilestone);

    /**
     * Find projects for purchaser role (SAISIE_BONS_COMMANDE milestone ready or in progress)
     */
    @Query("SELECT DISTINCT p FROM Projet p JOIN p.jalons j WHERE " +
            "j.type = 'SAISIE_BONS_COMMANDE' AND j.statut IN ('NON_DEMARRE', 'EN_COURS', 'TERMINE') " +
            "AND NOT EXISTS (SELECT j2 FROM Jalon j2 WHERE j2.projet = p AND j2.ordre < j.ordre AND j2.statut NOT IN ('TERMINE', 'VALIDE'))")
    List<Projet> findProjectsForPurchaser();

    /**
     * Find projects for production role (PRODUCTION milestone ready or in progress)
     */
    @Query("SELECT DISTINCT p FROM Projet p JOIN p.jalons j WHERE " +
            "j.type = 'PRODUCTION' AND j.statut IN ('NON_DEMARRE', 'EN_COURS', 'TERMINE') " +
            "AND NOT EXISTS (SELECT j2 FROM Jalon j2 WHERE j2.projet = p AND j2.ordre < j.ordre AND j2.statut NOT IN ('TERMINE', 'VALIDE'))")
    List<Projet> findProjectsForProduction();

    /**
     * Find projects for logistics role (RECEPTION_ARTICLES or EXPEDITION milestones)
     */
    @Query("SELECT DISTINCT p FROM Projet p JOIN p.jalons j WHERE " +
            "((j.type = 'RECEPTION_ARTICLES' OR j.type = 'EXPEDITION') " +
            "AND j.statut IN ('NON_DEMARRE', 'EN_COURS', 'TERMINE')) " +
            "AND NOT EXISTS (SELECT j2 FROM Jalon j2 WHERE j2.projet = p AND j2.ordre < j.ordre AND j2.statut NOT IN ('TERMINE', 'VALIDE'))")
    List<Projet> findProjectsForLogistics();

    /**
     * Count projects by current milestone
     */
    @Query("SELECT j.type, COUNT(DISTINCT p) FROM Projet p JOIN p.jalons j " +
            "WHERE j.statut = 'EN_COURS' GROUP BY j.type")
    List<Object[]> countProjectsByCurrentMilestone();

    /**
     * Find projects with active purchase orders
     */
    @Query("SELECT p FROM Projet p WHERE p.statut = 'EN_COURS' AND EXISTS " +
            "(SELECT bc FROM BonCommande bc WHERE bc.projet = p AND bc.statut IN ('VALIDE', 'ENVOYE'))")
    List<Projet> findProjetsWithActivePurchaseOrders();

    /**
     * Find projects in production
     */
    @Query("SELECT p FROM Projet p WHERE EXISTS " +
            "(SELECT prod FROM Production prod WHERE prod.projet = p AND prod.statut = 'EN_COURS')")
    List<Projet> findProjetsInProduction();

    /**
     * Find projects ready for shipping
     */
    @Query("SELECT p FROM Projet p WHERE EXISTS " +
            "(SELECT prod FROM Production prod WHERE prod.projet = p AND prod.statut = 'TERMINE') " +
            "AND p.statut != 'TERMINE'")
    List<Projet> findProjetsReadyForShipping();

    /**
     * Find projects by chef projet and status
     */
    @Query("SELECT p FROM Projet p WHERE p.chefProjet.id = :userId AND p.statut = :statut")
    List<Projet> findByChefProjetIdAndStatut(@Param("userId") Long userId, @Param("statut") StatutProjet statut);

    /**
     * Find projects by status list (for multiple statuses)
     */
    List<Projet> findByStatutIn(List<StatutProjet> statuts);

    /**
     * Default method to convert raw query results to Map
     */
    default Map<StatutProjet, Long> countGroupedByStatut() {
        Map<StatutProjet, Long> map = new HashMap<>();
        for (Object[] row : countGroupedByStatutRaw()) {
            map.put((StatutProjet) row[0], (Long) row[1]);
        }
        return map;
    }

    /**
     * Default method to get milestone distribution
     */
    default Map<TypeJalon, Long> getMilestoneDistribution() {
        Map<TypeJalon, Long> map = new HashMap<>();
        for (Object[] row : countProjectsByCurrentMilestone()) {
            map.put((TypeJalon) row[0], (Long) row[1]);
        }
        return map;
    }
}