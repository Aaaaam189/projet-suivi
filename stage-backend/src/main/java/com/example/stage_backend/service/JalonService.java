package com.example.stage_backend.service;

import com.example.stage_backend.dto.JalonDto;
import com.example.stage_backend.dto.ValidationJalonDto;
import com.example.stage_backend.exception.RessourceNotFoundException;
import com.example.stage_backend.model.*;
import com.example.stage_backend.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class JalonService {

    @Autowired
    private JalonRepository jalonRepository;

    @Autowired
    private ProjetRepository projetRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private HistoriqueProjetService historiqueService;

    @Autowired
    private NotificationService notificationService;

    public List<JalonDto> getJalonsByProjet(Long projetId) {
        return jalonRepository.findByProjetIdOrderByOrdreAsc(projetId).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public JalonDto getJalon(Long id) {
        Jalon jalon = jalonRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Jalon non trouvé"));
        return convertToDto(jalon);
    }

    public JalonDto updateJalon(Long id, JalonDto dto, String userEmail) {
        Jalon jalon = jalonRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Jalon non trouvé"));

        User currentUser = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RessourceNotFoundException("Utilisateur non trouvé"));

        // Mettre à jour les champs
        if (dto.getDescription() != null) {
            jalon.setDescription(dto.getDescription());
        }
        if (dto.getDateDebut() != null) {
            jalon.setDateDebut(dto.getDateDebut());
        }
        if (dto.getDateFin() != null) {
            jalon.setDateFin(dto.getDateFin());
        }
        if (dto.getCommentaires() != null) {
            jalon.setCommentaires(dto.getCommentaires());
        }

        // Gérer le changement de statut
        if (dto.getStatut() != null && !dto.getStatut().equals(jalon.getStatut())) {
            StatutJalon ancienStatut = jalon.getStatut();
            jalon.setStatut(dto.getStatut());

            // Si le jalon passe en cours, démarrer automatiquement
            if (dto.getStatut() == StatutJalon.EN_COURS && jalon.getDateDebut() == null) {
                jalon.setDateDebut(LocalDateTime.now());
            }

            // Si le jalon est terminé
            if (dto.getStatut() == StatutJalon.TERMINE && jalon.getDateFin() == null) {
                jalon.setDateFin(LocalDateTime.now());
            }

            // Ajouter à l'historique
            historiqueService.ajouterHistorique(jalon.getProjet(), TypeAction.MODIFICATION,
                    "Changement de statut du jalon " + jalon.getNom(),
                    currentUser, ancienStatut.toString(), dto.getStatut().toString());
        }

        jalon = jalonRepository.save(jalon);
        return convertToDto(jalon);
    }

    public JalonDto validerJalon(Long id, ValidationJalonDto validationDto, String userEmail) {
        Jalon jalon = jalonRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Jalon non trouvé"));

        User validateur = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RessourceNotFoundException("Utilisateur non trouvé"));

        // Vérifier les droits (chef de projet ou admin)
        if (!validateur.getRole().equals(Role.ROLE_CHEF_PROJET) && !validateur.getRole().equals(Role.ROLE_ADMIN)) {
            throw new RuntimeException("Vous n'avez pas les droits pour valider ce jalon");
        }

        if (validationDto.isValide()) {
            jalon.setStatut(StatutJalon.VALIDE);
            jalon.setValidePar(validateur);
            jalon.setDateValidation(LocalDateTime.now());

            // Passer au jalon suivant
            activerJalonSuivant(jalon);
        } else {
            jalon.setStatut(StatutJalon.BLOQUE);
        }

        if (validationDto.getCommentaires() != null) {
            jalon.setCommentaires(validationDto.getCommentaires());
        }

        jalon = jalonRepository.save(jalon);

        // Ajouter à l'historique
        historiqueService.ajouterHistorique(jalon.getProjet(), TypeAction.VALIDATION_JALON,
                "Validation du jalon " + jalon.getNom() + " : " + (validationDto.isValide() ? "Validé" : "Bloqué"),
                validateur, null, validationDto.getCommentaires());

        // Notifier le chef de projet
        if (jalon.getProjet().getChefProjet() != null && !jalon.getProjet().getChefProjet().getId().equals(validateur.getId())) {
            notificationService.creerNotification(jalon.getProjet().getChefProjet(),
                    "Jalon validé",
                    "Le jalon " + jalon.getNom() + " du projet " + jalon.getProjet().getReferenceProjet() + " a été validé",
                    TypeNotification.JALON_VALIDE, jalon.getProjet());
        }

        return convertToDto(jalon);
    }

    private void activerJalonSuivant(Jalon jalonValide) {
        jalonRepository.findByProjetIdAndOrdre(jalonValide.getProjet().getId(), jalonValide.getOrdre() + 1)
                .ifPresent(jalonSuivant -> {
                    if (jalonSuivant.getStatut() == StatutJalon.NON_DEMARRE) {
                        jalonSuivant.setStatut(StatutJalon.EN_COURS);
                        jalonSuivant.setDateDebut(LocalDateTime.now());
                        jalonRepository.save(jalonSuivant);
                    }
                });
    }

    public List<JalonDto> getJalonsAValider(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RessourceNotFoundException("Utilisateur non trouvé"));

        if (user.getRole().equals(Role.ROLE_CHEF_PROJET) || user.getRole().equals(Role.ROLE_ADMIN)) {
            return jalonRepository.findJalonsEnCoursByChefProjet(user.getId()).stream()
                    .map(this::convertToDto)
                    .collect(Collectors.toList());
        }

        return List.of();
    }

    private JalonDto convertToDto(Jalon jalon) {
        JalonDto dto = new JalonDto();
        dto.setId(jalon.getId());
        dto.setProjetId(jalon.getProjet().getId());
        dto.setType(jalon.getType());
        dto.setNom(jalon.getNom());
        dto.setDescription(jalon.getDescription());
        dto.setOrdre(jalon.getOrdre());
        dto.setStatut(jalon.getStatut());
        dto.setDateDebut(jalon.getDateDebut());
        dto.setDateFin(jalon.getDateFin());
        dto.setDateValidation(jalon.getDateValidation());

        if (jalon.getValidePar() != null) {
            dto.setValideParNom(jalon.getValidePar().getFirstname() + " " + jalon.getValidePar().getLastname());
        }

        dto.setCommentaires(jalon.getCommentaires());
        return dto;
    }
}