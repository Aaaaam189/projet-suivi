package com.example.stage_backend.service;

import com.example.stage_backend.model.*;
import com.example.stage_backend.repository.HistoriqueProjetRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class HistoriqueProjetService {

    @Autowired
    private HistoriqueProjetRepository historiqueRepository;

    public void ajouterHistorique(Projet projet, TypeAction action, String description,
                                  User utilisateur, String ancienneValeur, String nouvelleValeur) {
        HistoriqueProjet historique = new HistoriqueProjet();
        historique.setProjet(projet);
        historique.setAction(action);
        historique.setDescription(description);
        historique.setUtilisateur(utilisateur);
        historique.setAncienneValeur(ancienneValeur);
        historique.setNouvelleValeur(nouvelleValeur);

        historiqueRepository.save(historique);
    }

    public List<HistoriqueProjet> getHistoriqueProjet(Long projetId) {
        return historiqueRepository.findByProjetIdOrderByDateActionDesc(projetId);
    }
}
