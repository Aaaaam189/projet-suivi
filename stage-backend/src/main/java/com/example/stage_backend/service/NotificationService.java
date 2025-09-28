package com.example.stage_backend.service;

import com.example.stage_backend.dto.NotificationDto;
import com.example.stage_backend.model.*;
import com.example.stage_backend.repository.NotificationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class NotificationService {

    @Autowired
    private NotificationRepository notificationRepository;

    public void creerNotification(User destinataire, String titre, String message,
                                  TypeNotification type, Projet projet) {
        Notification notification = new Notification();
        notification.setDestinataire(destinataire);
        notification.setTitre(titre);
        notification.setMessage(message);
        notification.setType(type);
        notification.setProjet(projet);
        notification.setLu(false);

        if (projet != null) {
            notification.setLienAction("/projets/" + projet.getId());
        }

        notificationRepository.save(notification);
    }

    public List<NotificationDto> getNotificationsUtilisateur(Long userId) {
        return notificationRepository.findByDestinataire_IdOrderByDateCreationDesc(userId).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public List<NotificationDto> getNotificationsNonLues(Long userId) {
        return notificationRepository.findByDestinataire_IdAndLuFalseOrderByDateCreationDesc(userId).stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    public Long countNotificationsNonLues(Long userId) {
        return notificationRepository.countNotificationsNonLues(userId);
    }

    public void marquerCommeLue(Long notificationId) {
        notificationRepository.findById(notificationId).ifPresent(notification -> {
            notification.setLu(true);
            notification.setDateLecture(LocalDateTime.now());
            notificationRepository.save(notification);
        });
    }

    public void marquerToutesCommeLues(Long userId) {
        notificationRepository.marquerToutesCommeLues(userId);
    }

    private NotificationDto convertToDto(Notification notification) {
        NotificationDto dto = new NotificationDto();
        dto.setId(notification.getId());
        dto.setTitre(notification.getTitre());
        dto.setMessage(notification.getMessage());
        dto.setType(notification.getType());
        dto.setLu(notification.isLu());
        dto.setDateCreation(notification.getDateCreation());
        dto.setDateLecture(notification.getDateLecture());

        if (notification.getProjet() != null) {
            dto.setProjetId(notification.getProjet().getId());
            dto.setProjetReference(notification.getProjet().getReferenceProjet());
        }

        dto.setLienAction(notification.getLienAction());
        return dto;
    }
}