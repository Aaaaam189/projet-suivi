package com.example.stage_backend.dto;

public class ChangePasswordDto {
    private String currentPassword;
    private String newPassword;
    private String confirmNewPassword;

    public ChangePasswordDto() {
    }

    public ChangePasswordDto(String currentPassword, String confirmNewPassword, String newPassword) {
        this.currentPassword = currentPassword;
        this.confirmNewPassword = confirmNewPassword;
        this.newPassword = newPassword;
    }

    public String getCurrentPassword() {
        return currentPassword;
    }

    public void setCurrentPassword(String currentPassword) {
        this.currentPassword = currentPassword;
    }

    public String getNewPassword() {
        return newPassword;
    }

    public void setNewPassword(String newPassword) {
        this.newPassword = newPassword;
    }

    public String getConfirmNewPassword() {
        return confirmNewPassword;
    }

    public void setConfirmNewPassword(String confirmNewPassword) {
        this.confirmNewPassword = confirmNewPassword;
    }
}

