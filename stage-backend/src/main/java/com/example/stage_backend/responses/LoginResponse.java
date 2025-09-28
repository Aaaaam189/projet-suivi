package com.example.stage_backend.responses;

import com.example.stage_backend.model.Role;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class LoginResponse {
    private String token;
    private long expiresIn;
    private Role role;
    private long id;

    public LoginResponse(String token, long expiresIn, Role role, long id) {
        this.token = token;
        this.expiresIn = expiresIn;
        this.role = role;
        this.id = id;
    }
}
