package com.example.stage_backend.repository;

import com.example.stage_backend.model.HistoriqueProjet;
import com.example.stage_backend.model.TypeAction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface HistoriqueProjetRepository extends JpaRepository<HistoriqueProjet, Long> {
    List<HistoriqueProjet> findByProjetIdOrderByDateActionDesc(Long projetId);

    List<HistoriqueProjet> findByUtilisateurId(Long utilisateurId);

    @Query("SELECT h FROM HistoriqueProjet h WHERE h.projet.id = :projetId AND h.action = :action")
    List<HistoriqueProjet> findByProjetIdAndAction(@Param("projetId") Long projetId, @Param("action") TypeAction action);

    @Query("SELECT h FROM HistoriqueProjet h WHERE h.dateAction BETWEEN :dateDebut AND :dateFin ORDER BY h.dateAction DESC")
    List<HistoriqueProjet> findByPeriode(@Param("dateDebut") LocalDateTime dateDebut, @Param("dateFin") LocalDateTime dateFin);
}
