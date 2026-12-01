package com.campusconnect.user.service;

import com.campusconnect.user.dto.UserDtos.*;
import com.campusconnect.user.entity.Role;
import com.campusconnect.user.entity.User;
import com.campusconnect.user.exception.ApiException;
import com.campusconnect.user.repository.UserRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository repo;
    private final PasswordEncoder encoder;
    private final JwtService jwtService;

    public UserService(UserRepository repo, PasswordEncoder encoder, JwtService jwtService) {
        this.repo = repo;
        this.encoder = encoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public UserResponse register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (repo.existsByEmail(email)) {
            throw new ApiException(HttpStatus.CONFLICT, "Email already registered");
        }
        User user = new User();
        user.setName(req.name().trim());
        user.setEmail(email);
        user.setPasswordHash(encoder.encode(req.password()));
        user.setDepartment(req.department().trim());
        user.setSemester(req.semester());
        user.setGlobalRole(Role.STUDENT);   // always STUDENT, never taken from the request
        return toResponse(repo.save(user));
    }

    public AuthResponse login(LoginRequest req) {
        String email = req.email().trim().toLowerCase();
        User user = repo.findByEmail(email)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));
        if (!encoder.matches(req.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }
        return new AuthResponse(jwtService.generateToken(user), "Bearer",
                jwtService.expiresInSeconds(), toResponse(user));
    }

    public UserResponse getProfile(UUID id) {
        return toResponse(find(id));
    }

    @Transactional(readOnly = true)
    public List<UserResponse> searchUsers(String query) {
        List<User> users = (query == null || query.isBlank())
                ? repo.findTop50ByOrderByNameAsc()
                : repo.findTop20ByNameContainingIgnoreCaseOrEmailContainingIgnoreCaseOrderByNameAsc(
                        query.trim(), query.trim());
        return users.stream().map(this::toResponse).toList();
    }

    @Transactional
    public UserResponse updateProfile(UUID id, UpdateProfileRequest req) {
        User user = find(id);
        user.setName(req.name().trim());
        user.setDepartment(req.department().trim());
        user.setSemester(req.semester());
        return toResponse(repo.save(user));
    }

    private User find(UUID id) {
        return repo.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "User not found"));
    }

    private UserResponse toResponse(User u) {
        return new UserResponse(u.getId(), u.getName(), u.getEmail(),
                u.getDepartment(), u.getSemester(), u.getGlobalRole());
    }
}