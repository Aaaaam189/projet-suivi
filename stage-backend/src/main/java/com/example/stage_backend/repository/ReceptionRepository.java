package com.example.stage_backend.repository;

import com.example.stage_backend.model.Reception;
import com.example.stage_backend.model.StatutReception;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface ReceptionRepository extends JpaRepository<Reception, Long> {
    Optional<Reception> findByNumeroReception(String numeroReception);

    List<Reception> findByBonCommandeId(Long bonCommandeId);

    @Query("SELECT r FROM Reception r WHERE r.bonCommande.projet.id = :projetId")
    List<Reception> findByProjetId(@Param("projetId") Long projetId);

    List<Reception> findByStatut(StatutReception statut);

    @Query("SELECT r FROM Reception r WHERE r.dateReception BETWEEN :dateDebut AND :dateFin")
    List<Reception> findByPeriode(@Param("dateDebut") LocalDateTime dateDebut, @Param("dateFin") LocalDateTime dateFin);

    boolean existsByNumeroReception(String numeroReception);
}