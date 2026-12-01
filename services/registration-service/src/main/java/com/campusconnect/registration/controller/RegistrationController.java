package com.campusconnect.registration.controller;

import com.campusconnect.registration.dto.RegistrationDtos.ParticipantResponse;
import com.campusconnect.registration.dto.RegistrationDtos.RegistrationResponse;
import com.campusconnect.registration.service.RegistrationService;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/registrations")
public class RegistrationController {

    private final RegistrationService registrationService;

    public RegistrationController(RegistrationService registrationService) {
        this.registrationService = registrationService;
    }

    @PostMapping("/events/{eventId}")
    @ResponseStatus(HttpStatus.CREATED)
    public RegistrationResponse registerForEvent(
            @PathVariable UUID eventId,
            @AuthenticationPrincipal Jwt jwt) {
        return registrationService.registerForEvent(eventId, userId(jwt));
    }

    @DeleteMapping("/events/{eventId}")
    public RegistrationResponse cancelRegistration(
            @PathVariable UUID eventId,
            @AuthenticationPrincipal Jwt jwt) {
        return registrationService.cancelRegistration(eventId, userId(jwt));
    }

    @GetMapping("/me")
    public List<RegistrationResponse> listMyRegistrations(@AuthenticationPrincipal Jwt jwt) {
        return registrationService.listMyRegistrations(userId(jwt));
    }

    @GetMapping("/events/{eventId}")
    public List<ParticipantResponse> listEventParticipants(
            @PathVariable UUID eventId,
            @AuthenticationPrincipal Jwt jwt) {
        boolean isAdmin = "ADMIN".equals(jwt.getClaimAsString("role"));
        return registrationService.listEventParticipants(
                eventId, userId(jwt), isAdmin, jwt.getTokenValue());
    }

    private UUID userId(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }
}
