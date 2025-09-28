package com.example.stage_backend.repository;

import com.example.stage_backend.model.Notification;
import com.example.stage_backend.model.TypeNotification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findByDestinataire_IdOrderByDateCreationDesc(Long destinataireId);

    List<Notification> findByDestinataire_IdAndLuFalseOrderByDateCreationDesc(Long destinataireId);

    @Query("SELECT COUNT(n) FROM Notification n WHERE n.destinataire.id = :userId AND n.lu = false")
    Long countNotificationsNonLues(@Param("userId") Long userId);

    @Modifying
    @Query("UPDATE Notification n SET n.lu = true WHERE n.destinataire.id = :userId")
    void marquerToutesCommeLues(@Param("userId") Long userId);

    List<Notification> findByProjetId(Long projetId);

    List<Notification> findByDestinataire_IdAndType(Long destinataireId, TypeNotification type);

    List<Notification> findTop5ByOrderByDateCreationDesc();

    List<Notification> findByDestinataireIdAndLuFalse(Long destinataireId);
    Long countByDestinataireIdAndLuFalse(Long destinataireId);
    List<Notification> findByDestinataireId(Long destinataireId);
}