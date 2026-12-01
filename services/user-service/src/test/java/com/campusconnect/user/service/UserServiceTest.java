package com.campusconnect.user.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.campusconnect.user.dto.UserDtos.AuthResponse;
import com.campusconnect.user.dto.UserDtos.LoginRequest;
import com.campusconnect.user.dto.UserDtos.RegisterRequest;
import com.campusconnect.user.dto.UserDtos.UpdateProfileRequest;
import com.campusconnect.user.dto.UserDtos.UserResponse;
import com.campusconnect.user.entity.Role;
import com.campusconnect.user.entity.User;
import com.campusconnect.user.exception.ApiException;
import com.campusconnect.user.repository.UserRepository;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

class UserServiceTest {

    private final PasswordEncoder encoder = new BCryptPasswordEncoder();

    @Test
    void registerHashesPasswordNormalizesEmailAndAssignsStudentRole() {
        UserRepository repo = mock(UserRepository.class);
        JwtService jwtService = mock(JwtService.class);
        when(repo.existsByEmail("asha@college.edu")).thenReturn(false);
        when(repo.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UserService service = new UserService(repo, encoder, jwtService);
        UserResponse response = service.register(new RegisterRequest(
                "  Asha Rao ",
                "  Asha@College.edu ",
                "Password123!",
                " Computer Science ",
                5));

        assertEquals("Asha Rao", response.name());
        assertEquals("asha@college.edu", response.email());
        assertEquals(Role.STUDENT, response.role());

        var captor = org.mockito.ArgumentCaptor.forClass(User.class);
        verify(repo).save(captor.capture());
        assertNotEquals("Password123!", captor.getValue().getPasswordHash());
        assertTrue(encoder.matches("Password123!", captor.getValue().getPasswordHash()));
    }

    @Test
    void registerRejectsDuplicateEmail() {
        UserRepository repo = mock(UserRepository.class);
        JwtService jwtService = mock(JwtService.class);
        when(repo.existsByEmail("asha@college.edu")).thenReturn(true);

        UserService service = new UserService(repo, encoder, jwtService);
        ApiException ex = assertThrows(
                ApiException.class,
                () -> service.register(new RegisterRequest("Asha", "asha@college.edu", "Password123!", "CS", 5)));

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        verify(repo, never()).save(any());
    }

    @Test
    void loginReturnsJwtForValidCredentials() {
        UserRepository repo = mock(UserRepository.class);
        JwtService jwtService = mock(JwtService.class);
        User stored = new User();
        stored.setName("Asha");
        stored.setEmail("asha@college.edu");
        stored.setPasswordHash(encoder.encode("Password123!"));
        stored.setDepartment("CS");
        stored.setSemester(5);
        stored.setGlobalRole(Role.STUDENT);

        when(repo.findByEmail("asha@college.edu")).thenReturn(Optional.of(stored));
        when(jwtService.generateToken(stored)).thenReturn("jwt-token");
        when(jwtService.expiresInSeconds()).thenReturn(7200L);

        UserService service = new UserService(repo, encoder, jwtService);
        AuthResponse response = service.login(new LoginRequest("asha@college.edu", "Password123!"));

        assertEquals("jwt-token", response.token());
        assertEquals("Bearer", response.tokenType());
        assertEquals(Role.STUDENT, response.user().role());
    }

    @Test
    void loginRejectsInvalidPassword() {
        UserRepository repo = mock(UserRepository.class);
        JwtService jwtService = mock(JwtService.class);
        User stored = new User();
        stored.setEmail("asha@college.edu");
        stored.setPasswordHash(encoder.encode("Password123!"));
        stored.setGlobalRole(Role.STUDENT);

        when(repo.findByEmail("asha@college.edu")).thenReturn(Optional.of(stored));

        UserService service = new UserService(repo, encoder, jwtService);
        ApiException ex = assertThrows(
                ApiException.class,
                () -> service.login(new LoginRequest("asha@college.edu", "WrongPass!")));

        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatus());
    }

    @Test
    void updateProfileUpdatesNameDepartmentAndSemester() {
        UUID userId = UUID.randomUUID();
        UserRepository repo = mock(UserRepository.class);
        JwtService jwtService = mock(JwtService.class);
        User stored = new User();
        stored.setName("Old Name");
        stored.setEmail("asha@college.edu");
        stored.setDepartment("CS");
        stored.setSemester(4);
        stored.setGlobalRole(Role.STUDENT);

        when(repo.findById(userId)).thenReturn(Optional.of(stored));
        when(repo.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UserService service = new UserService(repo, encoder, jwtService);
        UserResponse updated = service.updateProfile(
                userId, new UpdateProfileRequest(" New Name ", " Information Technology ", 6));

        assertEquals("New Name", updated.name());
        assertEquals("Information Technology", updated.department());
        assertEquals(6, updated.semester());
    }
}
