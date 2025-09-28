package com.example.stage_backend.repository;

import com.example.stage_backend.model.Client;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ClientRepository extends JpaRepository<Client, Long> {
    Optional<Client> findByCodeClient(String codeClient);

    List<Client> findByActifTrue();

    List<Client> findByNomContainingIgnoreCase(String nom);

    boolean existsByCodeClient(String codeClient);
}