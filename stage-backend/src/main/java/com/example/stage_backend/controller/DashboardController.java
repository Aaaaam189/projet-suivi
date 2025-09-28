package com.example.stage_backend.controller;

import com.example.stage_backend.dto.DashboardDto;
import com.example.stage_backend.model.User;
import com.example.stage_backend.service.DashboardService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;

@RestController
@RequestMapping("/api/dashboard")
@CrossOrigin(origins = "http://localhost:3000")
public class DashboardController {

    @Autowired
    private DashboardService dashboardService;

    @GetMapping("/stats")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<DashboardDto> getDashboardStats(Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        DashboardDto stats = dashboardService.getDashboardStats(currentUser);
        return ResponseEntity.ok(stats);
    }
}