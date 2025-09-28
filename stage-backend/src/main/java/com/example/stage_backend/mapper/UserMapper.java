package com.example.stage_backend.mapper;

import com.example.stage_backend.dto.UserDto;
import com.example.stage_backend.model.User;
import org.springframework.stereotype.Component;

@Component
public class UserMapper {
    public static UserDto mapToUserDto(User user){
        UserDto userDto = new UserDto(
                user.getId(),
                user.getUsername(),
                user.getFirstname(),
                user.getLastname(),
                user.getEmail(),
                user.getRole(),
                user.getPassword(),
                user.getResetPasswordToken()
        );
        return userDto;
    }

    public static User mapToUser(UserDto userDto){
        User user = new User(
                userDto.getId(),
                userDto.getUsername(),
                userDto.getFirstname(),
                userDto.getLastname(),
                userDto.getEmail(),
                userDto.getRole(),
                userDto.getPassword(),
                userDto.getResetPasswordToken()
        );
        return user;
    }
}