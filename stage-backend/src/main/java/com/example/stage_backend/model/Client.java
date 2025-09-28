package com.example.stage_backend.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "clients")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Client {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String nom;

    @Column(unique = true)
    private String codeClient;

    private String adresse;
    private String telephone;
    private String email;
    private String contactPrincipal;

    @Column(nullable = false)
    private boolean actif = true;

    @OneToMany(mappedBy = "client")
    private List<Projet> projets = new ArrayList<>();
}