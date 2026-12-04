package com.campusconnect.club.controller;

import com.campusconnect.club.dto.PositionDtos.ApplicationRequest;
import com.campusconnect.club.dto.PositionDtos.ApplicationReviewRequest;
import com.campusconnect.club.dto.PositionDtos.EligiblePositionResponse;
import com.campusconnect.club.dto.PositionDtos.MyPositionApplicationResponse;
import com.campusconnect.club.dto.PositionDtos.PositionApplicationResponse;
import com.campusconnect.club.dto.PositionDtos.PositionRequest;
import com.campusconnect.club.dto.PositionDtos.PositionResponse;
import com.campusconnect.club.dto.PositionDtos.PositionReviewRequest;
import com.campusconnect.club.service.PositionService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class PositionController {

    private final PositionService positionService;

    public PositionController(PositionService positionService) {
        this.positionService = positionService;
    }

    @GetMapping("/clubs/{clubId}/positions")
    public List<PositionResponse> listOpenPositions(
            @PathVariable UUID clubId,
            @AuthenticationPrincipal Jwt jwt) {
        boolean admin = "ADMIN".equals(jwt.getClaimAsString("role"));
        return positionService.listOpenPositions(clubId, userId(jwt), admin);
    }

    @GetMapping("/position-applications/open")
    public List<EligiblePositionResponse> listEligibleOpenPositions(@AuthenticationPrincipal Jwt jwt) {
        return positionService.listEligibleOpenPositions(userId(jwt));
    }

    @PostMapping("/clubs/{clubId}/positions")
    @ResponseStatus(HttpStatus.CREATED)
    public PositionResponse createPosition(
            @PathVariable UUID clubId, @Valid @RequestBody PositionRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return positionService.createPosition(clubId, userId(jwt), request);
    }

    @PatchMapping("/clubs/{clubId}/positions/{positionId}")
    public PositionResponse reviewPosition(
            @PathVariable UUID clubId, @PathVariable UUID positionId,
            @Valid @RequestBody PositionReviewRequest request, @AuthenticationPrincipal Jwt jwt) {
        return positionService.reviewPosition(clubId, positionId, userId(jwt), request);
    }

    @PostMapping("/clubs/{clubId}/positions/{positionId}/applications")
    @ResponseStatus(HttpStatus.CREATED)
    public PositionApplicationResponse apply(
            @PathVariable UUID clubId, @PathVariable UUID positionId,
            @Valid @RequestBody ApplicationRequest request, @AuthenticationPrincipal Jwt jwt) {
        return positionService.apply(clubId, positionId, userId(jwt), request);
    }

    @GetMapping("/clubs/{clubId}/positions/{positionId}/applications")
    public List<PositionApplicationResponse> listApplications(
            @PathVariable UUID clubId, @PathVariable UUID positionId, @AuthenticationPrincipal Jwt jwt) {
        return positionService.listApplications(
                clubId, positionId, userId(jwt), "ADMIN".equals(jwt.getClaimAsString("role")));
    }

    @PatchMapping("/clubs/{clubId}/positions/{positionId}/applications/{applicationId}")
    public PositionApplicationResponse reviewApplication(
            @PathVariable UUID clubId, @PathVariable UUID positionId, @PathVariable UUID applicationId,
            @Valid @RequestBody ApplicationReviewRequest request, @AuthenticationPrincipal Jwt jwt) {
        return positionService.reviewApplication(
                clubId, positionId, applicationId, userId(jwt), request);
    }

    @GetMapping("/position-applications/me")
    public List<MyPositionApplicationResponse> listMyApplications(@AuthenticationPrincipal Jwt jwt) {
        return positionService.listMyApplications(userId(jwt));
    }

    private UUID userId(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }
}
