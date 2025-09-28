package com.example.stage_backend.service;

import com.example.stage_backend.dto.FournisseurDto;
import com.example.stage_backend.exception.RessourceNotFoundException;
import com.example.stage_backend.model.Fournisseur;
import com.example.stage_backend.repository.FournisseurRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class FournisseurService {

    @Autowired
    private FournisseurRepository fournisseurRepository;

    public FournisseurDto createFournisseur(FournisseurDto dto) {
        if (fournisseurRepository.existsByCodeFournisseur(dto.getCodeFournisseur())) {
            throw new RuntimeException("Un fournisseur avec ce code existe déjà");
        }

        Fournisseur fournisseur = new Fournisseur();
        fournisseur.setNom(dto.getNom());
        fournisseur.setCodeFournisseur(dto.getCodeFournisseur());
        fournisseur.setAdresse(dto.getAdresse());
        fournisseur.setTelephone(dto.getTelephone());
        fournisseur.setEmail(dto.getEmail());
        fournisseur.setContactCommercial(dto.getContactCommercial());
        fournisseur.setDelaiLivraisonMoyen(dto.getDelaiLivraisonMoyen());
        fournisseur.setActif(true);

        fournisseur = fournisseurRepository.save(fournisseur);
        return convertToDto(fournisseur);
    }

    public List<FournisseurDto> getAllFournisseurs() {
        return fournisseurRepository.findAll().stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public List<FournisseurDto> getFournisseursActifs() {
        return fournisseurRepository.findByActifTrue().stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public FournisseurDto getFournisseur(Long id) {
        Fournisseur fournisseur = fournisseurRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Fournisseur non trouvé"));
        return convertToDto(fournisseur);
    }

    public FournisseurDto updateFournisseur(Long id, FournisseurDto dto) {
        Fournisseur fournisseur = fournisseurRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Fournisseur non trouvé"));

        if (dto.getNom() != null) {
            fournisseur.setNom(dto.getNom());
        }
        if (dto.getAdresse() != null) {
            fournisseur.setAdresse(dto.getAdresse());
        }
        if (dto.getTelephone() != null) {
            fournisseur.setTelephone(dto.getTelephone());
        }
        if (dto.getEmail() != null) {
            fournisseur.setEmail(dto.getEmail());
        }
        if (dto.getContactCommercial() != null) {
            fournisseur.setContactCommercial(dto.getContactCommercial());
        }
        if (dto.getDelaiLivraisonMoyen() != null) {
            fournisseur.setDelaiLivraisonMoyen(dto.getDelaiLivraisonMoyen());
        }

        fournisseur = fournisseurRepository.save(fournisseur);
        return convertToDto(fournisseur);
    }

    public void deleteFournisseur(Long id) {
        Fournisseur fournisseur = fournisseurRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Fournisseur non trouvé"));

        if (!fournisseur.getBonsCommande().isEmpty()) {
            throw new RuntimeException("Impossible de supprimer ce fournisseur car il a des bons de commande associés");
        }

        fournisseurRepository.deleteById(id);
    }

    private FournisseurDto convertToDto(Fournisseur fournisseur) {
        FournisseurDto dto = new FournisseurDto();
        dto.setId(fournisseur.getId());
        dto.setNom(fournisseur.getNom());
        dto.setCodeFournisseur(fournisseur.getCodeFournisseur());
        dto.setAdresse(fournisseur.getAdresse());
        dto.setTelephone(fournisseur.getTelephone());
        dto.setEmail(fournisseur.getEmail());
        dto.setContactCommercial(fournisseur.getContactCommercial());
        dto.setDelaiLivraisonMoyen(fournisseur.getDelaiLivraisonMoyen());
        dto.setActif(fournisseur.isActif());
        return dto;
    }
}