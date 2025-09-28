package com.example.stage_backend.repository;

import com.example.stage_backend.model.Production;
import com.example.stage_backend.model.StatutProduction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductionRepository extends JpaRepository<Production, Long> {
    Optional<Production> findByProjetId(Long projetId);

    List<Production> findByStatut(StatutProduction statut);

    @Query("SELECT p FROM Production p WHERE p.statut = 'EN_COURS'")
    List<Production> findProductionsEnCours();

    @Query("SELECT p FROM Production p WHERE p.progressionPourcentage >= 100 AND p.statut != 'VALIDE'")
    List<Production> findProductionsAValider();
}
