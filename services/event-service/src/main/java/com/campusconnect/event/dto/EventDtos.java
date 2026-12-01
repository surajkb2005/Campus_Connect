package com.campusconnect.event.dto;

import com.campusconnect.event.entity.EventStatus;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;

public final class EventDtos {
    private EventDtos() {}

    public record EventRequest(
            @NotBlank @Size(max = 160) String title,
            @NotBlank @Size(max = 3000) String description,
            @NotBlank @Size(max = 80) String category,
            @NotBlank @Size(max = 200) String location,
            @NotNull @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant startsAt,
            @NotNull @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant endsAt,
            @NotNull @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant registrationDeadline,
            @Min(1) int capacity) {}

    public record CreateEventRequest(
            @NotNull UUID clubId,
            @NotBlank @Size(max = 160) String title,
            @NotBlank @Size(max = 3000) String description,
            @NotBlank @Size(max = 80) String category,
            @NotBlank @Size(max = 200) String location,
            @NotNull @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant startsAt,
            @NotNull @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant endsAt,
            @NotNull @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant registrationDeadline,
            @Min(1) int capacity) {}

    public record EventApprovalRequest(@NotNull EventStatus status) {}

    public record EventResponse(
            UUID id,
            UUID clubId,
            String title,
            String description,
            String category,
            String location,
            Instant startsAt,
            Instant endsAt,
            Instant registrationDeadline,
            int capacity,
            int registeredCount,
            EventStatus status,
            UUID createdByUserId,
            Instant createdAt,
            Instant updatedAt) {}

    public record CoordinatorCheckResponse(boolean isCoordinator) {}

    public record SeatMutationResponse(UUID eventId, int capacity, int registeredCount) {}
}
