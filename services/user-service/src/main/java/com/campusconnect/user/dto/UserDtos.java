package com.campusconnect.user.dto;

import com.campusconnect.user.entity.Role;
import jakarta.validation.constraints.*;
import java.util.UUID;

public final class UserDtos {
    private UserDtos() {}

    // Note: there is deliberately NO role field. Self-registration is always STUDENT.
    public record RegisterRequest(
            @NotBlank @Size(max = 100) String name,
            @NotBlank @Email @Size(max = 150) String email,
            @NotBlank @Size(min = 8, max = 72) String password,
            @NotBlank @Size(max = 100) String department,
            @NotNull @Min(1) @Max(12) Integer semester) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password) {}

    public record UpdateProfileRequest(
            @NotBlank @Size(max = 100) String name,
            @NotBlank @Size(max = 100) String department,
            @NotNull @Min(1) @Max(12) Integer semester) {}

    public record UserResponse(
            UUID id, String name, String email,
            String department, Integer semester, Role role) {}

    public record AuthResponse(
            String token, String tokenType, long expiresInSeconds, UserResponse user) {}
}