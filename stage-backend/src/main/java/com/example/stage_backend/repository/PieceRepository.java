package com.example.stage_backend.repository;


import com.example.stage_backend.model.Piece;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PieceRepository extends JpaRepository<Piece, Long> {
    List<Piece> findByNomenclatureId(Long nomenclatureId);
}