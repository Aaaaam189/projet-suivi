package com.example.stage_backend.service;

import org.springframework.security.core.Authentication;
import com.example.stage_backend.dto.ChangePasswordDto;
import com.example.stage_backend.dto.CreateEmployeeDto;
import com.example.stage_backend.dto.UserDto;
import com.example.stage_backend.dto.UserProfileDto;
import com.example.stage_backend.exception.RessourceNotFoundException;
import com.example.stage_backend.mapper.UserMapper;
import com.example.stage_backend.model.Role;
import com.example.stage_backend.model.User;
import com.example.stage_backend.repository.UserRepository;

import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class UserService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JavaMailSender mailSender;

    public UserService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       JavaMailSender mailSender) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.mailSender = mailSender;
    }

    public List<User> getAllUsers() {
        List<User> users = new ArrayList<>();
        userRepository.findAll().forEach(users::add);
        return users;
    }

    public User createEmployee(CreateEmployeeDto dto) {
        User employee = new User();
        employee.setUsername(dto.getUsername());
        employee.setEmail(dto.getEmail());
        employee.setFirstname(dto.getFirstname());
        employee.setLastname(dto.getLastname());
        employee.setPassword(passwordEncoder.encode(dto.getPassword()));
        employee.setRole(Role.ROLE_EMPLOYEE);
        employee.setEnabled(true);
        return userRepository.save(employee);
    }

    public List<UserDto> getAllEmployees() {
        List<User> employees = userRepository.findByRole(Role.ROLE_EMPLOYEE);
        return employees.stream()
                .map(user -> new UserDto(user.getId(), user.getFirstname(), user.getLastname(), user.getUsername()))
                .collect(Collectors.toList());
    }

    public User getUserRaw(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new RessourceNotFoundException("Utilisateur non trouvé avec l'id : " + id));
    }

    public User updateUserFromProfileDto(Long id, UserProfileDto dto) {
        User user = getUserRaw(id);
        user.setUsername(dto.getUsername());
        user.setFirstname(dto.getFirstname());
        user.setLastname(dto.getLastname());
        user.setEmail(dto.getEmail());
        return userRepository.save(user);
    }

    public UserDto createUser(UserDto userDto) {
        User user = UserMapper.mapToUser(userDto);
        user.setPassword(passwordEncoder.encode(user.getPassword()));
        User savedUser = userRepository.save(user);
        return UserMapper.mapToUserDto(savedUser);
    }

    public UserDto getUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() ->
                        new RessourceNotFoundException("Nous n'avons trouvé aucun utilisateur correspondant à l'ID fourni : " + id + ". Veuillez vérifier l'ID et réessayer"));
        return UserMapper.mapToUserDto(user);
    }

    public List<UserDto> getUsersByRole(List<Role> roles) {
        List<User> users = userRepository.findByRoleIn(roles);
        return users.stream().map(UserMapper::mapToUserDto).collect(Collectors.toList());
    }

    public void changePassword(Long id, ChangePasswordDto changePasswordDto) {
        User user = userRepository.findById(id)
                .orElseThrow(() ->
                        new RessourceNotFoundException("Nous n'avons trouvé aucun utilisateur correspondant à l'ID fourni : " + id + ". Veuillez vérifier l'ID et réessayer"));

        if (!passwordEncoder.matches(changePasswordDto.getCurrentPassword(), user.getPassword())) {
            throw new RuntimeException("Mot de passe actuel incorrect");
        }

        if (!changePasswordDto.getNewPassword().equals(changePasswordDto.getConfirmNewPassword())) {
            throw new RuntimeException("Le nouveau mot de passe et sa confirmation ne correspondent pas");
        }

        user.setPassword(passwordEncoder.encode(changePasswordDto.getNewPassword()));
        userRepository.save(user);
    }

    public UserDto updateUser(Long id, UserDto userDto) {
        User user = userRepository.findById(id)
                .orElseThrow(() ->
                        new RessourceNotFoundException("Nous n'avons trouvé aucun utilisateur correspondant à l'ID fourni : " + id + ". Veuillez vérifier l'ID et réessayer"));
        user.setFirstname(userDto.getFirstname());
        user.setLastname(userDto.getLastname());
        user.setUsername(userDto.getUsername());
        user.setEmail(userDto.getEmail());
        User savedUser = userRepository.save(user);
        return UserMapper.mapToUserDto(savedUser);
    }

    public void deleteUser(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() ->
                        new RessourceNotFoundException("Nous n'avons trouvé aucun utilisateur correspondant à l'ID fourni : " + id + ". Veuillez vérifier l'ID et réessayer"));
        userRepository.deleteById(id);
    }

    public void updateResetPasswordToken(String token, String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new RessourceNotFoundException("Nous n'avons trouvé aucun utilisateur avec l'email : " + email + ". Veuillez vérifier l'email et réessayer"));
        user.setResetPasswordToken(token);
        userRepository.save(user);
    }

    public User getByResetPasswordToken(String token) {
        return userRepository.findByResetPasswordToken(token)
                .orElseThrow(() -> new RessourceNotFoundException("Token invalide"));
    }

    public void updatePassword(User user, String newPassword) {
        user.setPassword(passwordEncoder.encode(newPassword));
        user.setResetPasswordToken(null);
        userRepository.save(user);
    }

    public User getUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found with email: " + email));
    }

    /**
     * Get user ID by email
     */
    public Long getUserIdByEmail(String email) {
        return getUserByEmail(email).getId();
    }

    /**
     * Check if user has specific role
     */
    public boolean userHasRole(String email, String roleName) {
        User user = getUserByEmail(email);
        return user.getRole().name().equals(roleName);
    }

    /**
     * Check if user is admin
     */
    public boolean isAdmin(String email) {
        return userHasRole(email, "ADMIN");
    }

    /**
     * Check if user is chef de projet
     */
    public boolean isChefProjet(String email) {
        return userHasRole(email, "CHEF_PROJET");
    }

    /**
     * Check if user is acheteur
     */
    public boolean isAcheteur(String email) {
        return userHasRole(email, "ACHETEUR");
    }

    /**
     * Get users by role name
     */
    public List<User> getUsersByRoleName(String roleName) {
        // Assuming you have a method to find by role
        return userRepository.findAll().stream()
                .filter(user -> user.getRole().name().equals(roleName))
                .collect(Collectors.toList());
    }

    public UserDto changeUserRole(Long userId, Role newRole) {
        // Find the user
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé avec l'id: " + userId));

        // Optional: Prevent admin from removing their own admin role (to avoid lockout)
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof User) {
            User currentUser = (User) authentication.getPrincipal();
            if (currentUser.getId().equals(userId) &&
                    user.getRole() == Role.ROLE_ADMIN &&
                    newRole != Role.ROLE_ADMIN) {
                throw new RuntimeException("Vous ne pouvez pas supprimer votre propre rôle d'administrateur");
            }
        }

        System.out.println("Changing role for user " + user.getUsername() +
                " from " + user.getRole() + " to " + newRole);

        user.setRole(newRole);
        User updatedUser = userRepository.save(user);

        return convertToDto(updatedUser);
    }


    private UserDto convertToDto(User user) {
        UserDto dto = new UserDto();
        dto.setId(user.getId());
        dto.setUsername(user.getUsername());
        dto.setFirstname(user.getFirstname());
        dto.setLastname(user.getLastname());
        dto.setEmail(user.getEmail());
        dto.setRole(user.getRole());
        return dto;
    }
}

