package com.campusconnect.club.dto;

import com.campusconnect.club.entity.PositionApplicationStatus;
import com.campusconnect.club.entity.PositionStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

public final class PositionDtos {
    private PositionDtos() {}

    public record PositionRequest(
            @NotBlank @Size(max = 120) String title,
            @NotBlank @Size(max = 2000) String description) {}

    public record PositionReviewRequest(@NotNull PositionStatus status) {}

    public record ApplicationRequest(
            @NotBlank @Size(max = 2000) String statement) {}

    public record ApplicationReviewRequest(@NotNull PositionApplicationStatus status) {}

    public record PositionResponse(
            UUID id, UUID clubId, String title, String description, PositionStatus status,
            Instant createdAt, Instant updatedAt) {}

    public record EligiblePositionResponse(
            UUID id, UUID clubId, String clubName, String title, String description, PositionStatus status,
            Instant createdAt, Instant updatedAt) {}

    public record PositionApplicationResponse(
            UUID id, UUID positionId, UUID clubId, UUID userId, String statement,
            PositionApplicationStatus status, Instant appliedAt, Instant updatedAt) {}

    public record MyPositionApplicationResponse(
            UUID id, UUID positionId, UUID clubId, String clubName, String positionTitle,
            String statement, PositionApplicationStatus status, Instant appliedAt, Instant updatedAt) {}
}
