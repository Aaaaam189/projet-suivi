package com.example.stage_backend.repository;

import com.example.stage_backend.model.Nomenclature;
import com.example.stage_backend.model.StatutNomenclature;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NomenclatureRepository extends JpaRepository<Nomenclature, Long> {
    List<Nomenclature> findByProjetId(Long projetId);

    List<Nomenclature> findByProjetIdAndStatut(Long projetId, StatutNomenclature statut);

    @Query("SELECT n FROM Nomenclature n WHERE n.projet.id = :projetId AND n.bonCommande IS NULL")
    List<Nomenclature> findNonCommandees(@Param("projetId") Long projetId);

    @Query("SELECT COUNT(n) FROM Nomenclature n WHERE n.projet.id = :projetId AND n.statut = 'A_COMMANDER'")
    Long countArticlesACommander(@Param("projetId") Long projetId);

    List<Nomenclature> findAll();

    @Query("SELECT n FROM Nomenclature n WHERE n.projet.chefProjet.id = :chefProjetId")
    List<Nomenclature> findByChefProjetId(@Param("chefProjetId") Long chefProjetId);

    @Query("SELECT n FROM Nomenclature n JOIN FETCH n.projet p WHERE p.chefProjet.id = :chefProjetId")
    List<Nomenclature> findByChefProjetIdWithProject(@Param("chefProjetId") Long chefProjetId);
}

