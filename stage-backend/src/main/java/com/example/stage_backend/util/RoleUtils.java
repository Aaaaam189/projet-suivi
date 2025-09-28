package com.example.stage_backend.util;

import com.example.stage_backend.model.Role;
import com.example.stage_backend.model.User;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

@Component
public class RoleUtils {

    public boolean isReadOnly(Authentication auth) {
        User user = (User) auth.getPrincipal();
        return user.getRole() == Role.ROLE_EMPLOYEE;
    }

    public boolean canModifyProject(Authentication auth, Long projetId) {
        User user = (User) auth.getPrincipal();
        return user.getRole() == Role.ROLE_ADMIN ||
                user.getRole() == Role.ROLE_CHEF_PROJET;
    }

    public boolean canCreatePurchaseOrder(Authentication auth) {
        User user = (User) auth.getPrincipal();
        return user.getRole() == Role.ROLE_ADMIN ||
                user.getRole() == Role.ROLE_ACHETEUR ||
                user.getRole() == Role.ROLE_CHEF_PROJET;
    }

    public boolean canManageProduction(Authentication auth) {
        User user = (User) auth.getPrincipal();
        return user.getRole() == Role.ROLE_ADMIN ||
                user.getRole() == Role.ROLE_RESPONSABLE_PRODUCTION;
    }

    public boolean canManageShipping(Authentication auth) {
        User user = (User) auth.getPrincipal();
        return user.getRole() == Role.ROLE_ADMIN ||
                user.getRole() == Role.ROLE_LOGISTIQUE;
    }
}