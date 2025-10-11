package com.example.stage_backend.repository;
import com.example.stage_backend.model.Production;
import com.example.stage_backend.model.StatutProduction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface ProductionRepository extends JpaRepository<Production, Long> {
    List<Production> findAll();

    Optional<Production> findByProjetId(Long projetId);

    List<Production> findByStatut(StatutProduction statut);

    @Query("SELECT p FROM Production p WHERE p.statut = 'EN_COURS'")
    List<Production> findProductionsEnCours();

    @Query("SELECT p FROM Production p WHERE p.progressionPourcentage >= 100 AND p.statut != 'VALIDE'")
    List<Production> findProductionsAValider();

    default boolean existsByProjetId(Long projetId) {
        return findByProjetId(projetId).isPresent();
    }

    // Find productions that are overdue
    @Query("SELECT p FROM Production p WHERE p.dateFinPrevue < :currentDate AND p.statut NOT IN (:statut1, :statut2)")
    List<Production> findByDateFinPrevueBeforeAndStatutNotAndStatutNot(
            @Param("currentDate") LocalDateTime currentDate,
            @Param("statut1") StatutProduction statut1,
            @Param("statut2") StatutProduction statut2);
}
