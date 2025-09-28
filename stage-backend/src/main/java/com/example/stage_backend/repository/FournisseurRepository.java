package com.example.stage_backend.repository;

import com.example.stage_backend.model.Fournisseur;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FournisseurRepository extends JpaRepository<Fournisseur, Long> {
    Optional<Fournisseur> findByCodeFournisseur(String codeFournisseur);

    List<Fournisseur> findByActifTrue();

    List<Fournisseur> findByNomContainingIgnoreCase(String nom);

    boolean existsByCodeFournisseur(String codeFournisseur);
}
