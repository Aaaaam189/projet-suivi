package com.example.stage_backend.controller;

import com.example.stage_backend.dto.LoginUserDto;
import com.example.stage_backend.dto.RegisterUserDto;
import com.example.stage_backend.dto.VerifyUserDto;
import com.example.stage_backend.model.User;
import com.example.stage_backend.responses.LoginResponse;
import com.example.stage_backend.service.AuthenticationService;
import com.example.stage_backend.service.EmailService;
import com.example.stage_backend.service.JwtService;
import com.example.stage_backend.service.UserService;
import jakarta.mail.MessagingException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@CrossOrigin(origins = "http://localhost:3000", allowCredentials = "true")
@RequestMapping("/auth")
@RestController
public class AuthenticationController {
    private final JwtService jwtService;
    private final AuthenticationService authenticationService;
    private final UserService userService;
    private final EmailService emailService;

    public AuthenticationController(JwtService jwtService, AuthenticationService authenticationService, UserService userService, EmailService emailService) {
        this.jwtService = jwtService;
        this.authenticationService = authenticationService;
        this.userService = userService;
        this.emailService = emailService;
    }

    @PostMapping("/signup")
    public ResponseEntity<User> register(@RequestBody RegisterUserDto registerUserDto) {
        User registeredUser = authenticationService.signup(registerUserDto);
        return ResponseEntity.ok(registeredUser);
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponse> authenticate(@RequestBody LoginUserDto loginUserDto){
        User authenticatedUser = authenticationService.authenticate(loginUserDto);
        String jwtToken = jwtService.generateToken(authenticatedUser);
        LoginResponse loginResponse = new LoginResponse(jwtToken, jwtService.getExpirationTime(), authenticatedUser.getRole(), authenticatedUser.getId());
        return ResponseEntity.ok(loginResponse);
    }

    @PostMapping("/verify")
    public ResponseEntity<?> verifyUser(@RequestBody VerifyUserDto verifyUserDto) {
        try {
            authenticationService.verifyUser(verifyUserDto);
            return ResponseEntity.ok("Account verified successfully");
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/resend")
    public ResponseEntity<?> resendVerificationCode(@RequestParam String email) {
        try {
            authenticationService.resendVerificationCode(email);
            return ResponseEntity.ok("Verification code sent");
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/validate")
    public ResponseEntity<Map<String, String>> validateToken(@RequestHeader("Authorization") String authHeader) {
        try {
            String token = authHeader.replace("Bearer ", "");
            boolean isValid = jwtService.validateToken(token);

            if (!isValid) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
            }

            String role = jwtService.extractRole(token); // Assume you have this method
            Map<String, String> response = new HashMap<>();
            response.put("role", role);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
    }


    private String extractToken(HttpServletRequest request) {
        String authHeader = request.getHeader("Authorization");
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            return authHeader.substring(7);
        }
        return null;
    }

    @CrossOrigin(origins = "http://localhost:3000")
    @PostMapping("/forgot_password")
    public ResponseEntity<String> processForgotPassword(@RequestParam String email, HttpServletRequest request) {
        System.out.println("email received: " + email);
        String token = UUID.randomUUID().toString();

        try {
            userService.updateResetPasswordToken(token, email);
            String resetPasswordLink = "http://localhost:3000/reset_password?token=" + token;
            sendEmail(email, resetPasswordLink);
            return ResponseEntity.ok("A password reset link has been sent to your email: " + email);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("An error occurred.");
        }
    }

    public void sendEmail(String recipientEmail, String link) {
        String subject = "Voilà le lien pour modifier votre mot de passe";
        String htmlMessage = "<html>"
                + "<body style=\"font-family: Arial, sans-serif;\">"
                + "<div style=\"background-color: #f5f5f5; padding: 20px;\">"
                + "<h2 style=\"color: #333;\">Bonjour !</h2>"
                + "<p style=\"font-size: 16px;\">Vous avez demandé à réinitialiser votre mot de passe.</p>"
                + "<p style=\"font-size: 16px;\">Cliquez sur le lien ci-dessous pour changer votre mot de passe :</p>"
                + "<div style=\"background-color: #fff; padding: 20px; border-radius: 5px; box-shadow: 0 0 10px rgba(0,0,0,0.1);\">"
                + "<h3 style=\"color: #333;\">Verification Code:</h3>"
                + "<p style=\"font-size: 18px; font-weight: bold; color: #007bff;\"><a href=\"" + link + "\">Changer mon mot de passe</a></p>"
                + "<p style=\"font-size: 16px;\">Ignorez cet e-mail si vous vous souvenez de votre mot de passe ou si vous n'avez pas fait cette demande.</p>"
                + "</div>"
                + "</div>"
                + "</body>"
                + "</html>";

        try {
            emailService.sendVerificationEmail(recipientEmail, subject, htmlMessage);
        } catch (MessagingException e) {
            e.printStackTrace();
        }
    }

    @CrossOrigin(origins = "http://localhost:3000")
    @PostMapping("/reset_password")
    public ResponseEntity<String> processResetPassword(@RequestParam String token, @RequestBody Map<String, String> requestBody) {
        try {
            String password = requestBody.get("password");
            User user = userService.getByResetPasswordToken(token);
            if (user == null) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("Invalid token.");
            } else {
                userService.updatePassword(user, password);
                return ResponseEntity.ok("Votre mot de passe a été réinitialisé avec succès.");
            }
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("Une erreur s'est produite.");
        }
    }
}
