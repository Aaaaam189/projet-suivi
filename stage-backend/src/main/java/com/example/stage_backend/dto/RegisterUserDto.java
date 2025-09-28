package com.example.stage_backend.dto;

import lombok.*;

@Getter
@Setter
public class RegisterUserDto {
    private String email;
    private String password;
    private String username;
    private String firstname;
    private String lastname;

}
