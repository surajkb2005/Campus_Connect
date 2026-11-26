package com.campusconnect.club.controller;

import com.campusconnect.club.dto.ClubDtos.CoordinatorCheckResponse;
import com.campusconnect.club.exception.ClubApiException;
import com.campusconnect.club.service.ClubService;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/internal/clubs")
public class InternalClubController {

    private final ClubService clubService;

    public InternalClubController(ClubService clubService) {
        this.clubService = clubService;
    }

    @GetMapping("/{clubId}/coordinators/{userId}/check")
    public CoordinatorCheckResponse checkCoordinator(
            @PathVariable UUID clubId,
            @PathVariable UUID userId,
            @AuthenticationPrincipal Jwt jwt) {
        if (!userId.toString().equals(jwt.getSubject())) {
            throw new ClubApiException(HttpStatus.FORBIDDEN, "A user can only verify their own coordinator access.");
        }
        return new CoordinatorCheckResponse(clubService.isCoordinator(clubId, userId));
    }
}
