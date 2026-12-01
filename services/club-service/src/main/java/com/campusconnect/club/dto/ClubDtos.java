package com.campusconnect.club.dto;

import com.campusconnect.club.entity.ClubRole;
import com.campusconnect.club.entity.ClubStatus;
import com.campusconnect.club.entity.MembershipStatus;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public final class ClubDtos {
    private ClubDtos() {}

    public record ClubRequest(
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Size(max = 2000) String description,
            @NotBlank @Size(max = 80) String category,
            @Email @Size(max = 150) String contactEmail) {}

    public record ClubApprovalRequest(
            @NotNull ClubStatus status,
            UUID coordinatorUserId) {}

    public record MembershipReviewRequest(@NotNull MembershipStatus status) {}

    public record ClubResponse(
            UUID id,
            String name,
            String description,
            String category,
            String contactEmail,
            ClubStatus status,
            UUID createdByUserId,
            UUID coordinatorUserId,
            String coordinatorName,
            String coordinatorEmail,
            Instant createdAt,
            Instant updatedAt) {}

    public record MembershipResponse(
            UUID id,
            UUID clubId,
            UUID userId,
            String userName,
            String userEmail,
            String department,
            Integer semester,
            ClubRole clubRole,
            MembershipStatus status,
            Instant requestedAt,
            Instant updatedAt) {}

    public record MyMembershipResponse(
            UUID membershipId,
            UUID clubId,
            String clubName,
            String category,
            ClubStatus clubStatus,
            ClubRole clubRole,
            MembershipStatus status,
            Instant requestedAt,
            Instant updatedAt) {}

    public record CoordinatorCheckResponse(boolean isCoordinator) {}

    public record UserSummary(
            UUID id,
            String name,
            String email,
            String department,
            Integer semester,
            String role) {}
}
