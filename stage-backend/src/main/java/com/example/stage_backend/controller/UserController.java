package com.example.stage_backend.controller;

import com.example.stage_backend.dto.ChangePasswordDto;
import com.example.stage_backend.dto.UserDto;
import com.example.stage_backend.model.Role;
import com.example.stage_backend.model.User;
import com.example.stage_backend.repository.UserRepository;
import com.example.stage_backend.service.EmailService;
import com.example.stage_backend.service.UserService;
import jakarta.mail.MessagingException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RequestMapping("/users")
@CrossOrigin(origins = "http://localhost:3000")
@RestController
public class UserController {
    @Autowired
    private final UserService userService;
    private final UserRepository userRepository;
    @Autowired
    private JavaMailSender mailSender;
    private final EmailService emailService;

    private final PasswordEncoder passwordEncoder;

    public UserController(UserService userService, UserRepository userRepository, EmailService emailService, PasswordEncoder passwordEncoder) {
        this.userService = userService;
        this.userRepository = userRepository;
        this.emailService = emailService;
        this.passwordEncoder = passwordEncoder;
    }

    // Get authenticated user - Available to any authenticated user
    @GetMapping("/me")
    public ResponseEntity<User> authenticatedUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        User currentUser = (User) authentication.getPrincipal();
        return ResponseEntity.ok(currentUser);
    }

    // Get all users - ADMIN ONLY
    @GetMapping("/")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<List<User>> allUsers() {
        List <User> users = userService.getAllUsers();
        return ResponseEntity.ok(users);
    }

    // Get all employees - ADMIN ONLY
    @GetMapping("/employees")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public List<UserDto> getAllEmployees() {
        return userService.getAllEmployees();
    }

    // Forgot password - Available to anyone (even unauthenticated)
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
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body("An error occurred while processing your request.");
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

    // Reset password - Available to anyone with valid token
    @PostMapping("/reset_password")
    public ResponseEntity<String> processResetPassword(@RequestParam String token, @RequestBody Map<String, String> requestBody) {
        try {
            String password = requestBody.get("password");
            User user = userService.getByResetPasswordToken(token);
            if (user == null) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("Invalid token.");
            } else {
                userService.updatePassword(user, password);
                return ResponseEntity.ok("Votre mot de passe a été réinitialisé avec succès.\n");
            }
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("Une erreur s'est produite.\n");
        }
    }

    // Change password - Users can change their own password OR admin can change any user's password
    @PutMapping("/{id}/changer-mot-de-passe")
    @PreAuthorize("hasAuthority('ROLE_ADMIN') or #id == authentication.principal.id")
    public ResponseEntity<String> changePassword(@PathVariable("id") Long id, @RequestBody ChangePasswordDto changePasswordDto){
        try {
            userService.changePassword(id, changePasswordDto);
            return ResponseEntity.ok("Mot de passe changé avec succès");
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Create user - ADMIN ONLY
    @PostMapping
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<UserDto> createUser(@RequestBody UserDto userDto){
        UserDto savedUser = userService.createUser(userDto);
        return new ResponseEntity<>(savedUser, HttpStatus.CREATED);
    }

    // Get user by ID - ADMIN ONLY (or user viewing their own profile)
    @GetMapping("{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN') or #id == authentication.principal.id")
    public ResponseEntity<User> getUserById(@PathVariable("id") Long id){
        User user = userService.getUserRaw(id);
        return ResponseEntity.ok(user);
    }

    // Test endpoint - Can be removed in production
    @GetMapping("test")
    public ResponseEntity<User> testUser() {
        User user = new User();
        user.setId(1L);
        user.setUsername("testuser");
        user.setFirstname("Test");
        user.setLastname("User");
        user.setEmail("test@example.com");
        return ResponseEntity.ok(user);
    }

    // Get all users - ADMIN ONLY
    @GetMapping
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<List<UserDto>> getAllUsers(){
        List<UserDto> userDtos = userService.getAllEmployees();
        return ResponseEntity.ok(userDtos);
    }

    // Get users by roles - ADMIN ONLY
    @GetMapping("/roles")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<List<UserDto>> getUsersByRoles(
            @RequestParam(value = "roles") List<Role> roles){
        List<UserDto> userDtos = userService.getUsersByRole(roles);
        return ResponseEntity.ok(userDtos);
    }

    // Update user - ADMIN ONLY (or user updating their own profile)
    @PutMapping("{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN') or #id == authentication.principal.id")
    public ResponseEntity<UserDto> updateUser(@PathVariable("id") Long id, @RequestBody UserDto userDto){
        UserDto updatedUser = userService.updateUser(id, userDto);
        return ResponseEntity.ok(updatedUser);
    }

    // Delete user - ADMIN ONLY
    @DeleteMapping("{id}")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<String> deleteUser(@PathVariable("id") Long id){
        userService.deleteUser(id);
        return ResponseEntity.ok("Utilisateur supprimé avec succès");
    }

    // Change user role - ADMIN ONLY
    @PutMapping("{id}/role")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    public ResponseEntity<UserDto> changeUserRole(@PathVariable("id") Long id, @RequestBody Map<String, String> request){
        String roleName = request.get("role");
        if (roleName == null) {
            return ResponseEntity.badRequest().build();
        }

        try {
            Role newRole = Role.valueOf(roleName);
            UserDto updatedUser = userService.changeUserRole(id, newRole);
            return ResponseEntity.ok(updatedUser);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().build();
        }
    }
}