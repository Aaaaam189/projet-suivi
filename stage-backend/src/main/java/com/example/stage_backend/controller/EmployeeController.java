package com.example.stage_backend.controller;

import com.example.stage_backend.dto.ChangePasswordDto;
import com.example.stage_backend.dto.CreateEmployeeDto;
import com.example.stage_backend.dto.UserProfileDto;
import com.example.stage_backend.model.User;
import com.example.stage_backend.service.EmailService;
import com.example.stage_backend.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/employees")
@CrossOrigin(origins = "http://localhost:3000")
public class EmployeeController {

    @Autowired
    private UserService userService;
    @Autowired
    private EmailService emailService;

    @PostMapping("/add")
    @PreAuthorize("hasRole('ROLE_ADMIN')")
    public ResponseEntity<User> createEmployee(@RequestBody CreateEmployeeDto dto) {
        User saved = userService.createEmployee(dto);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ROLE_ADMIN') or #id == authentication.principal.id")
    public ResponseEntity<UserProfileDto> getUserProfile(@PathVariable Long id) {
        User user = userService.getUserRaw(id);
        UserProfileDto dto = new UserProfileDto(
                user.getId(),
                user.getUsername(),
                user.getFirstname(),
                user.getLastname(),
                user.getEmail());
        return ResponseEntity.ok(dto);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ROLE_ADMIN') or #id == authentication.principal.id")
    public ResponseEntity<UserProfileDto> updateUserProfile(
            @PathVariable Long id,
            @RequestBody UserProfileDto dto) {
        User updatedUser = userService.updateUserFromProfileDto(id, dto);
        UserProfileDto updatedDto = new UserProfileDto(
                updatedUser.getId(),
                updatedUser.getUsername(),
                updatedUser.getFirstname(),
                updatedUser.getLastname(),
                updatedUser.getEmail()
        );
        return ResponseEntity.ok(updatedDto);
    }

    @PutMapping("/{id}/changer-mot-de-passe")
    @PreAuthorize("hasRole('ROLE_ADMIN') or #id == authentication.principal.id")
    public ResponseEntity<String> changePassword(@PathVariable("id") Long id, @RequestBody ChangePasswordDto changePasswordDto){
        try {
            userService.changePassword(id, changePasswordDto);
            return ResponseEntity.ok("Mot de passe changé avec succès");
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping
    @PreAuthorize("hasRole('ROLE_ADMIN')")
    public ResponseEntity<List<UserProfileDto>> getAllEmployees() {
        List<User> users = userService.getAllUsers();
        List<UserProfileDto> employeeDtos = users.stream()
                .map(user -> new UserProfileDto(
                        user.getId(),
                        user.getUsername(),
                        user.getFirstname(),
                        user.getLastname(),
                        user.getEmail()))
                .toList();
        return ResponseEntity.ok(employeeDtos);
    }
}