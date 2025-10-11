package com.example.stage_backend.repository;

import com.example.stage_backend.model.Role;
import com.example.stage_backend.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    Optional<User> findByVerificationCode(String verificationCode);
    List<User> findByRole(Role role);
    Optional<User> findByUsername (String username);
    List<User> findByRoleIn(List<Role> roles);
    Optional<User> findByResetPasswordToken(String token);

    boolean existsByEmail(String email);

    boolean existsByUsername(String username);

    // Add this method if you need to find by either username or email in one query
    @Query("SELECT u FROM User u WHERE u.username = :identifier OR u.email = :identifier")
    Optional<User> findByUsernameOrEmail(@Param("identifier") String identifier);

    @Query("SELECT u.id FROM User u")
    List<Long> findAllUserIds();
}
