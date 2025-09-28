package com.example.stage_backend.repository;

import com.example.stage_backend.model.*;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface JalonRepository extends JpaRepository<Jalon, Long> {
    List<Jalon> findByProjetIdOrderByOrdreAsc(Long projetId);

    List<Jalon> findByProjetIdAndStatut(Long projetId, StatutJalon statut);

    Optional<Jalon> findByProjetIdAndType(Long projetId, TypeJalon type);

    @Query("SELECT j FROM Jalon j WHERE j.projet.id = :projetId AND j.ordre = :ordre")
    Optional<Jalon> findByProjetIdAndOrdre(@Param("projetId") Long projetId, @Param("ordre") Integer ordre);

    @Query("SELECT j FROM Jalon j WHERE j.statut = 'EN_COURS' AND j.projet.chefProjet.id = :userId")
    List<Jalon> findJalonsEnCoursByChefProjet(@Param("userId") Long userId);

    @Query("SELECT j FROM Jalon j WHERE j.statut = com.example.stage_backend.model.StatutJalon.TERMINE")
    List<Jalon> findJalonsPendingValidation();
}