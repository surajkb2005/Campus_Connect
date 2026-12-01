package com.campusconnect.club.controller;

import com.campusconnect.club.dto.ClubDtos.ClubApprovalRequest;
import com.campusconnect.club.dto.ClubDtos.ClubRequest;
import com.campusconnect.club.dto.ClubDtos.ClubResponse;
import com.campusconnect.club.dto.ClubDtos.MyMembershipResponse;
import com.campusconnect.club.dto.ClubDtos.MembershipResponse;
import com.campusconnect.club.dto.ClubDtos.MembershipReviewRequest;
import com.campusconnect.club.entity.ClubStatus;
import com.campusconnect.club.service.ClubService;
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
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/clubs")
public class ClubController {

    private final ClubService clubService;

    public ClubController(ClubService clubService) {
        this.clubService = clubService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ClubResponse createClub(
            @Valid @RequestBody ClubRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return clubService.createClub(request, userId(jwt));
    }

    @GetMapping
    public List<ClubResponse> listApprovedClubs() {
        return clubService.listApprovedClubs();
    }

    @GetMapping("/pending")
    public List<ClubResponse> listPendingClubs() {
        return clubService.listPendingClubs();
    }

    @GetMapping("/admin")
    public List<ClubResponse> listAllClubsForAdmin(
            @org.springframework.web.bind.annotation.RequestParam(required = false) ClubStatus status) {
        return clubService.listAllClubsForAdmin(status);
    }

    @GetMapping("/{clubId}")
    public ClubResponse getClub(@PathVariable UUID clubId) {
        return clubService.getApprovedClub(clubId);
    }

    @GetMapping("/memberships/me")
    public List<MyMembershipResponse> listMyMemberships(@AuthenticationPrincipal Jwt jwt) {
        return clubService.listMyMemberships(userId(jwt));
    }

    @PatchMapping("/{clubId}/approval")
    public ClubResponse reviewClub(
            @PathVariable UUID clubId,
            @Valid @RequestBody ClubApprovalRequest request) {
        return clubService.reviewClub(clubId, request);
    }

    @PostMapping("/{clubId}/join")
    @ResponseStatus(HttpStatus.CREATED)
    public MembershipResponse requestMembership(
            @PathVariable UUID clubId,
            @AuthenticationPrincipal Jwt jwt) {
        return clubService.requestMembership(clubId, userId(jwt));
    }

    @GetMapping("/{clubId}/membership-requests")
    public List<MembershipResponse> listMembershipRequests(
            @PathVariable UUID clubId,
            @AuthenticationPrincipal Jwt jwt) {
        return clubService.listMembershipRequests(clubId, userId(jwt));
    }

    @PatchMapping("/{clubId}/memberships/{membershipId}")
    public MembershipResponse reviewMembership(
            @PathVariable UUID clubId,
            @PathVariable UUID membershipId,
            @Valid @RequestBody MembershipReviewRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return clubService.reviewMembership(clubId, membershipId, userId(jwt), request);
    }

    @GetMapping("/{clubId}/members")
    public List<MembershipResponse> listMembers(
            @PathVariable UUID clubId,
            @AuthenticationPrincipal Jwt jwt) {
        boolean admin = "ADMIN".equals(jwt.getClaimAsString("role"));
        return clubService.listMembers(clubId, userId(jwt), admin);
    }

    @PutMapping("/{clubId}")
    public ClubResponse updateClub(
            @PathVariable UUID clubId,
            @Valid @RequestBody ClubRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return clubService.updateClub(clubId, userId(jwt), request);
    }

    private UUID userId(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }
}
