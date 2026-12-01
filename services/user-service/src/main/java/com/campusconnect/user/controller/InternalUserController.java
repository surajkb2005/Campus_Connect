package com.campusconnect.user.controller;

import com.campusconnect.user.dto.UserDtos.UserResponse;
import com.campusconnect.user.exception.ApiException;
import com.campusconnect.user.service.UserService;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/internal/users")
public class InternalUserController {

    private final UserService userService;
    private final String internalSecret;

    public InternalUserController(
            UserService userService,
            @Value("${app.internal-secret:dev-only-campusconnect-internal-secret}") String internalSecret) {
        this.userService = userService;
        this.internalSecret = internalSecret;
    }

    @GetMapping("/{id}")
    public UserResponse getUser(
            @PathVariable UUID id,
            @RequestHeader(value = "X-Internal-Secret", required = false) String secret) {
        if (secret == null || !MessageDigest.isEqual(
                internalSecret.getBytes(StandardCharsets.UTF_8),
                secret.getBytes(StandardCharsets.UTF_8))) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Internal service access denied.");
        }
        return userService.getProfile(id);
    }
}
