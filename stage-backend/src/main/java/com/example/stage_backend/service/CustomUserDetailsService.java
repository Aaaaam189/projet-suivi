package com.example.stage_backend.service;

import com.example.stage_backend.model.User;
import com.example.stage_backend.model.Role;
import com.example.stage_backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;

@Service
public class CustomUserDetailsService implements UserDetailsService {

    @Autowired
    private UserRepository userRepository;

    @Override
    @Transactional
    public UserDetails loadUserByUsername(String emailOrUsername) throws UsernameNotFoundException {
        System.out.println("=== USER DETAILS SERVICE ===");
        System.out.println("Looking for user with identifier: " + emailOrUsername);

        User user = null;

        // First try to find by email (priority)
        user = userRepository.findByEmail(emailOrUsername).orElse(null);

        if (user != null) {
            System.out.println("User found by email: " + user.getEmail());
        }

        // If not found by email, try by username as fallback
        if (user == null) {
            System.out.println("User not found by email, trying username...");
            user = userRepository.findByUsername(emailOrUsername).orElse(null);

            if (user != null) {
                System.out.println("User found by username: " + user.getUsername());
                System.out.println("User's email is: " + user.getEmail());
            }
        }

        if (user == null) {
            System.err.println("User not found with email or username: " + emailOrUsername);
            throw new UsernameNotFoundException("User not found with email or username: " + emailOrUsername);
        }

        System.out.println("User authenticated: " + user.getEmail() + " (username: " + user.getUsername() + ") with role: " + user.getRole());

        return new CustomUserPrincipal(user);
    }

    // Inner class for UserDetails implementation
    public static class CustomUserPrincipal implements UserDetails {
        private final User user;

        public CustomUserPrincipal(User user) {
            this.user = user;
        }

        @Override
        public Collection<? extends GrantedAuthority> getAuthorities() {
            List<SimpleGrantedAuthority> authorities = new ArrayList<>();

            Role role = user.getRole();
            if (role != null) {
                String roleString = role.toString();
                if (!roleString.startsWith("ROLE_")) {
                    roleString = "ROLE_" + roleString;
                }
                authorities.add(new SimpleGrantedAuthority(roleString));
            }

            return authorities;
        }

        @Override
        public String getPassword() {
            return user.getPassword();
        }

        @Override
        public String getUsername() {
            // ✅ CRITICAL CHANGE: Return EMAIL instead of username
            // This is what Spring Security will use as the principal name
            return user.getEmail();
        }

        @Override
        public boolean isAccountNonExpired() {
            return true;
        }

        @Override
        public boolean isAccountNonLocked() {
            return true;
        }

        @Override
        public boolean isCredentialsNonExpired() {
            return true;
        }

        @Override
        public boolean isEnabled() {
            return user.isEnabled();
        }

        // Helper methods
        public User getUser() {
            return user;
        }

        public Long getId() {
            return user.getId();
        }

        public String getEmail() {
            return user.getEmail();
        }

        public String getActualUsername() {
            return user.getUsername();
        }
    }
}