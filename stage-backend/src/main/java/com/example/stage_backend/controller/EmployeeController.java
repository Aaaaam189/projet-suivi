package com.example.stage_backend.controller;

import com.example.stage_backend.dto.ChangePasswordDto;
import com.example.stage_backend.dto.CreateEmployeeDto;
import com.example.stage_backend.dto.UserProfileDto;
import com.example.stage_backend.model.User;
import com.example.stage_backend.service.EmailService;
import com.example.stage_backend.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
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
    public ResponseEntity<User> createEmployee(@RequestBody CreateEmployeeDto dto) {
        User saved = userService.createEmployee(dto);
        return ResponseEntity.ok(saved);
    }
    @GetMapping("/{id}")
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
    public ResponseEntity<String> changePassword(@PathVariable("id") Long id, @RequestBody ChangePasswordDto changePasswordDto){
        try {
            userService.changePassword(id, changePasswordDto);
            return ResponseEntity.ok("Mot de passe changé avec succès");
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}

