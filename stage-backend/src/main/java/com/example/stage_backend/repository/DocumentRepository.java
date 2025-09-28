package com.example.stage_backend.repository;

import com.example.stage_backend.model.Document;
import com.example.stage_backend.model.TypeDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DocumentRepository extends JpaRepository<Document, Long> {
    List<Document> findByProjetId(Long projetId);

    List<Document> findByProjetIdAndType(Long projetId, TypeDocument type);

    List<Document> findByJalonId(Long jalonId);

    @Query("SELECT d FROM Document d WHERE d.projet.id = :projetId ORDER BY d.dateUpload DESC")
    List<Document> findByProjetIdOrderByDateUploadDesc(@Param("projetId") Long projetId);

    @Query("SELECT SUM(d.tailleFichier) FROM Document d WHERE d.projet.id = :projetId")
    Long getTailleTotaleDocuments(@Param("projetId") Long projetId);
}
