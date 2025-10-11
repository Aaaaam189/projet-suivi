package com.example.stage_backend.repository;

import com.example.stage_backend.model.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface JalonRepository extends JpaRepository<Jalon, Long> {
    List<Jalon> findByProjetIdOrderByOrdreAsc(Long projetId);

    List<Jalon> findByProjetIdAndStatut(Long projetId, StatutJalon statut);

    Optional<Jalon> findByProjetIdAndType(Long projetId, TypeJalon type);

    @Query("SELECT j FROM Jalon j WHERE j.projet.id = :projetId AND j.ordre = :ordre")
    Optional<Jalon> findByProjetIdAndOrdre(@Param("projetId") Long projetId, @Param("ordre") Integer ordre);


    @Query("SELECT j FROM Jalon j WHERE j.statut = com.example.stage_backend.model.StatutJalon.TERMINE")
    List<Jalon> findJalonsPendingValidation();

    @Query("SELECT j FROM Jalon j WHERE j.statut = :statut")
    List<Jalon> findJalonsByStatut(@Param("statut") StatutJalon statut);

    List<Jalon> findByAssignedUserId(Long userId);
    List<Jalon> findByStatutAndAssignedUserId(StatutJalon statut, Long userId);
    List<Jalon> findByStatut(StatutJalon statut);


    List<Jalon> findByAssignedUserIdOrderByDueDateAsc(Long assignedUserId);

    List<Jalon> findByProjetIdAndAssignedUserId(Long projetId, Long assignedUserId);

    // For Chef de Projet to see milestones needing validation
    @Query("SELECT j FROM Jalon j WHERE j.projet.chefProjet.id = :chefProjetId AND j.statut = 'EN_VALIDATION'")
    List<Jalon> findJalonsEnValidationByChefProjet(@Param("chefProjetId") Long chefProjetId);

    List<Jalon> findByProjetIdAndOrdreLessThan(Long projetId, int ordre);
    List<Jalon> findAllByOrderByOrdreAsc();
    List<Jalon> findByAssignedUserIdOrderByOrdreAsc(Long assignedUserId);

    List<Jalon> findByAssignedUserIdAndStatut(Long assignedUserId, StatutJalon statut);
    boolean existsByProjetIdAndAssignedUserId(Long projetId, Long assignedUserId);

    List<Jalon> findByStatutIn(List<StatutJalon> statuts);

    List<Jalon> findByAssignedUserIdAndStatutIn(Long assignedUserId, List<StatutJalon> statuts);

    @Query("SELECT j FROM Jalon j WHERE j.projet.chefProjet.id = :chefProjetId AND j.statut = 'EN_VALIDATION'")
    List<Jalon> findJalonsEnCoursByChefProjet(@Param("chefProjetId") Long chefProjetId);

    @Query("SELECT j FROM Jalon j WHERE j.dueDate < :now AND j.statut NOT IN (com.example.stage_backend.model.StatutJalon.TERMINE, com.example.stage_backend.model.StatutJalon.VALIDE)")
    List<Jalon> findOverdueMilestones(@Param("now") LocalDateTime now);

}