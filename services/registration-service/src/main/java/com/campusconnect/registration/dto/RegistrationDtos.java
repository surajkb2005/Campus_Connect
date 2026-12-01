package com.campusconnect.registration.dto;

import com.campusconnect.registration.entity.RegistrationStatus;
import java.time.Instant;
import java.util.UUID;

public final class RegistrationDtos {
    private RegistrationDtos() {}

    public record EventSummary(
            UUID id,
            UUID clubId,
            String title,
            String category,
            String location,
            Instant startsAt,
            Instant endsAt,
            Instant registrationDeadline,
            int capacity,
            int registeredCount,
            String status) {}

    public record RegistrationResponse(
            UUID id,
            UUID eventId,
            UUID userId,
            RegistrationStatus status,
            Instant registeredAt,
            Instant cancelledAt,
            EventSummary event) {}

    public record ParticipantResponse(
            UUID registrationId,
            UUID userId,
            String name,
            String email,
            String department,
            Integer semester,
            RegistrationStatus status,
            Instant registeredAt) {}

    public record UserSummary(
            UUID id,
            String name,
            String email,
            String department,
            int semester,
            String role) {}

    public record CoordinatorCheckResponse(boolean isCoordinator) {}

    public record SeatMutationResponse(UUID eventId, int capacity, int registeredCount) {}

    public record ErrorPayload(String message, String error, Integer status) {}
}
