package com.example.stage_backend.repository;

import com.example.stage_backend.model.Expedition;
import com.example.stage_backend.model.StatutExpedition;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface ExpeditionRepository extends JpaRepository<Expedition, Long> {
    List<Expedition> findAll();

    Optional<Expedition> findByNumeroExpedition(String numeroExpedition);

    List<Expedition> findByProjetId(Long projetId);

    List<Expedition> findByBonCommandeId(Long bonCommandeId);

    List<Expedition> findByStatut(StatutExpedition statut);

    @Query("SELECT e FROM Expedition e WHERE e.statut = 'EN_TRANSIT' AND e.dateLivraisonPrevue < :date")
    List<Expedition> findExpeditionsEnRetard(@Param("date") LocalDateTime date);

    boolean existsByNumeroExpedition(String numeroExpedition);

    List<Expedition> findByProjetIdAndStatut(Long projetId, StatutExpedition statut);
}