package com.example.stage_backend.controller;

import com.example.stage_backend.dto.NotificationDto;
import com.example.stage_backend.model.User;
import com.example.stage_backend.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@CrossOrigin(origins = "http://localhost:3000")
public class NotificationController {

    @Autowired
    private NotificationService notificationService;

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<NotificationDto>> getNotifications(Authentication authentication) {
        User user = (User) authentication.getPrincipal();
        List<NotificationDto> notifications = notificationService.getNotificationsUtilisateur(user.getId());
        return ResponseEntity.ok(notifications);
    }

    @GetMapping("/non-lues")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<NotificationDto>> getNotificationsNonLues(Authentication authentication) {
        User user = (User) authentication.getPrincipal();
        List<NotificationDto> notifications = notificationService.getNotificationsNonLues(user.getId());
        return ResponseEntity.ok(notifications);
    }

    @GetMapping("/count")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Map<String, Long>> countNotificationsNonLues(Authentication authentication) {
        User user = (User) authentication.getPrincipal();
        Long count = notificationService.countNotificationsNonLues(user.getId());
        Map<String, Long> response = new HashMap<>();
        response.put("count", count);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{id}/lire")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Void> marquerCommeLue(@PathVariable Long id) {
        notificationService.marquerCommeLue(id);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/lire-toutes")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Void> marquerToutesCommeLues(Authentication authentication) {
        User user = (User) authentication.getPrincipal();
        notificationService.marquerToutesCommeLues(user.getId());
        return ResponseEntity.ok().build();
    }
}