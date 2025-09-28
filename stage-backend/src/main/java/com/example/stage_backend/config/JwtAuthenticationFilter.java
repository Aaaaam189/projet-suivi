package com.example.stage_backend.config;

import com.example.stage_backend.service.JwtService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.HandlerExceptionResolver;

import java.io.IOException;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    private final HandlerExceptionResolver handlerExceptionResolver;
    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;

    public JwtAuthenticationFilter(
            JwtService jwtService,
            UserDetailsService userDetailsService,
            HandlerExceptionResolver handlerExceptionResolver
    ) {
        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
        this.handlerExceptionResolver = handlerExceptionResolver;
    }

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {

        // Log the request details
        System.out.println("=== JWT FILTER START ===");
        System.out.println("Request URI: " + request.getRequestURI());
        System.out.println("Request Method: " + request.getMethod());

        final String authHeader = request.getHeader("Authorization");

        if (authHeader == null) {
            System.out.println("No Authorization header found");
            filterChain.doFilter(request, response);
            return;
        }

        if (!authHeader.startsWith("Bearer ")) {
            System.out.println("Authorization header doesn't start with Bearer");
            filterChain.doFilter(request, response);
            return;
        }

        try {
            final String jwt = authHeader.substring(7);
            System.out.println("JWT Token extracted: " + jwt.substring(0, Math.min(jwt.length(), 20)) + "...");

            final String userIdentifier = jwtService.extractUsername(jwt);
            System.out.println("User identifier from token: " + userIdentifier);

            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            System.out.println("Current authentication: " + authentication);

            if (userIdentifier != null && authentication == null) {
                System.out.println("Loading user details for: " + userIdentifier);

                UserDetails userDetails = null;

                // Load user by username or email
                try {
                    userDetails = this.userDetailsService.loadUserByUsername(userIdentifier);
                    System.out.println("User loaded successfully: " + userDetails.getUsername());
                    System.out.println("User enabled: " + userDetails.isEnabled());
                } catch (Exception e) {
                    System.err.println("Failed to load user: " + e.getMessage());
                    e.printStackTrace();
                }

                if (userDetails != null && jwtService.isTokenValid(jwt, userDetails)) {
                    System.out.println("Token is valid for user: " + userDetails.getUsername());
                    System.out.println("User authorities: " + userDetails.getAuthorities());

                    UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(
                            userDetails,
                            null,
                            userDetails.getAuthorities()
                    );

                    authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authToken);

                    System.out.println("Authentication set successfully");
                } else {
                    System.out.println("Token validation failed or user not found");
                }
            }

            System.out.println("=== JWT FILTER END - Proceeding to next filter ===");
            filterChain.doFilter(request, response);

        } catch (Exception exception) {
            System.err.println("JWT Filter Exception: " + exception.getMessage());
            exception.printStackTrace();
            handlerExceptionResolver.resolveException(request, response, null, exception);
        }
    }
}