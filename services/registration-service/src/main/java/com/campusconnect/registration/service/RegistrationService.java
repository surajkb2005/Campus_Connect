package com.campusconnect.registration.service;

import com.campusconnect.registration.dto.RegistrationDtos.CoordinatorCheckResponse;
import com.campusconnect.registration.dto.RegistrationDtos.ErrorPayload;
import com.campusconnect.registration.dto.RegistrationDtos.EventSummary;
import com.campusconnect.registration.dto.RegistrationDtos.ParticipantResponse;
import com.campusconnect.registration.dto.RegistrationDtos.RegistrationResponse;
import com.campusconnect.registration.dto.RegistrationDtos.SeatMutationResponse;
import com.campusconnect.registration.dto.RegistrationDtos.UserSummary;
import com.campusconnect.registration.entity.Registration;
import com.campusconnect.registration.entity.RegistrationStatus;
import com.campusconnect.registration.exception.RegistrationApiException;
import com.campusconnect.registration.repository.RegistrationRepository;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Service
public class RegistrationService {

    private static final Logger log = LoggerFactory.getLogger(RegistrationService.class);
    private static final String INTERNAL_SECRET_HEADER = "X-Internal-Secret";

    private final RegistrationRepository registrationRepository;
    private final RestClient restClient;
    private final String eventServiceUrl;
    private final String clubServiceUrl;
    private final String userServiceUrl;
    private final String internalSecret;

    public RegistrationService(
            RegistrationRepository registrationRepository,
            RestClient.Builder restClientBuilder,
            @Value("${app.event-service-url:http://localhost:8083}") String eventServiceUrl,
            @Value("${app.club-service-url:http://localhost:8082}") String clubServiceUrl,
            @Value("${app.user-service-url:http://localhost:8081}") String userServiceUrl,
            @Value("${app.internal-secret:dev-only-campusconnect-internal-secret}") String internalSecret) {
        this.registrationRepository = registrationRepository;
        this.restClient = restClientBuilder.build();
        this.eventServiceUrl = eventServiceUrl;
        this.clubServiceUrl = clubServiceUrl;
        this.userServiceUrl = userServiceUrl;
        this.internalSecret = internalSecret;
    }

    @Transactional
    public RegistrationResponse registerForEvent(UUID eventId, UUID userId) {
        Registration existing = registrationRepository.findByEventIdAndUserId(eventId, userId).orElse(null);
        if (existing != null && existing.getStatus() == RegistrationStatus.CONFIRMED) {
            throw new RegistrationApiException(HttpStatus.CONFLICT, "You are already registered for this event.");
        }

        reserveEventSeat(eventId);

        Registration registration = existing != null ? existing : new Registration();
        registration.setEventId(eventId);
        registration.setUserId(userId);
        registration.setStatus(RegistrationStatus.CONFIRMED);
        registration.setRegisteredAt(Instant.now());
        registration.setCancelledAt(null);

        Registration saved;
        try {
            saved = registrationRepository.saveAndFlush(registration);
        } catch (RuntimeException exception) {
            log.warn("Registration persistence failed for event {} and user {}; releasing reserved seat", eventId, userId, exception);
            releaseSeatQuietly(eventId);
            throw exception;
        }

        return toResponse(saved, fetchEventQuietly(eventId));
    }

    @Transactional
    public RegistrationResponse cancelRegistration(UUID eventId, UUID userId) {
        Registration registration = registrationRepository.findByEventIdAndUserId(eventId, userId)
                .orElseThrow(() -> new RegistrationApiException(HttpStatus.NOT_FOUND, "Registration not found."));
        if (registration.getStatus() == RegistrationStatus.CANCELLED) {
            throw new RegistrationApiException(HttpStatus.CONFLICT, "This registration has already been cancelled.");
        }

        EventSummary event = fetchEventRequired(eventId);
        if (event.startsAt() != null && !event.startsAt().isAfter(Instant.now())) {
            throw new RegistrationApiException(
                    HttpStatus.CONFLICT, "Registrations cannot be cancelled after the event has started.");
        }

        registration.setStatus(RegistrationStatus.CANCELLED);
        registration.setCancelledAt(Instant.now());
        Registration saved = registrationRepository.saveAndFlush(registration);

        releaseEventSeat(eventId);
        return toResponse(saved, fetchEventQuietly(eventId));
    }

    @Transactional(readOnly = true)
    public List<RegistrationResponse> listMyRegistrations(UUID userId) {
        List<Registration> registrations = registrationRepository.findAllByUserIdOrderByRegisteredAtDesc(userId);
        Map<UUID, EventSummary> eventCache = new HashMap<>();
        return registrations.stream()
                .map(registration -> {
                    EventSummary summary = eventCache.computeIfAbsent(
                            registration.getEventId(), this::fetchEventQuietly);
                    return toResponse(registration, summary);
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ParticipantResponse> listEventParticipants(
            UUID eventId, UUID requesterId, boolean isAdmin, String token) {
        EventSummary event = fetchEventRequired(eventId);
        if (!isAdmin) {
            requireCoordinator(event.clubId(), requesterId, token);
        }
        return registrationRepository.findAllByEventIdAndStatusOrderByRegisteredAtAsc(
                        eventId, RegistrationStatus.CONFIRMED)
                .stream()
                .map(registration -> toParticipantResponse(registration, fetchUserQuietly(registration.getUserId())))
                .toList();
    }

    private void reserveEventSeat(UUID eventId) {
        String url = eventServiceUrl + "/internal/events/" + eventId + "/reserve-seat";
        try {
            SeatMutationResponse response = restClient.post()
                    .uri(url)
                    .header(INTERNAL_SECRET_HEADER, internalSecret)
                    .exchange((req, res) -> {
                        if (res.getStatusCode().isError()) {
                            ErrorPayload err = res.bodyTo(ErrorPayload.class);
                            HttpStatus status = HttpStatus.resolve(res.getStatusCode().value());
                            String message = err != null && err.message() != null
                                    ? err.message()
                                    : "Unable to reserve a seat for this event.";
                            throw new RegistrationApiException(
                                    status != null ? status : HttpStatus.BAD_GATEWAY, message);
                        }
                        return res.bodyTo(SeatMutationResponse.class);
                    });
            if (response == null) {
                throw new RegistrationApiException(HttpStatus.BAD_GATEWAY, "Event service returned an empty seat reservation.");
            }
        } catch (RegistrationApiException exception) {
            throw exception;
        } catch (RestClientException exception) {
            log.error("Failed to reserve seat on event-service for event {}", eventId, exception);
            throw new RegistrationApiException(HttpStatus.BAD_GATEWAY, "Unable to reach the event service to reserve a seat.");
        }
    }

    private void releaseEventSeat(UUID eventId) {
        String url = eventServiceUrl + "/internal/events/" + eventId + "/release-seat";
        try {
            restClient.post()
                    .uri(url)
                    .header(INTERNAL_SECRET_HEADER, internalSecret)
                    .exchange((req, res) -> {
                        if (res.getStatusCode().isError()) {
                            ErrorPayload err = res.bodyTo(ErrorPayload.class);
                            HttpStatus status = HttpStatus.resolve(res.getStatusCode().value());
                            String message = err != null && err.message() != null
                                    ? err.message()
                                    : "Unable to release event seat.";
                            throw new RegistrationApiException(
                                    status != null ? status : HttpStatus.BAD_GATEWAY, message);
                        }
                        return res.bodyTo(SeatMutationResponse.class);
                    });
        } catch (RegistrationApiException exception) {
            throw exception;
        } catch (RestClientException exception) {
            log.error("Failed to release seat on event-service for event {}", eventId, exception);
            throw new RegistrationApiException(HttpStatus.BAD_GATEWAY, "Unable to reach the event service to release the seat.");
        }
    }

    private void releaseSeatQuietly(UUID eventId) {
        try {
            releaseEventSeat(eventId);
        } catch (RuntimeException exception) {
            log.error("Compensation release-seat failed for event {}", eventId, exception);
        }
    }

    private EventSummary fetchEventRequired(UUID eventId) {
        String url = eventServiceUrl + "/internal/events/" + eventId;
        try {
            EventSummary event = restClient.get()
                    .uri(url)
                    .header(INTERNAL_SECRET_HEADER, internalSecret)
                    .exchange((req, res) -> {
                        if (res.getStatusCode().isError()) {
                            ErrorPayload err = res.bodyTo(ErrorPayload.class);
                            HttpStatus status = HttpStatus.resolve(res.getStatusCode().value());
                            String message = err != null && err.message() != null ? err.message() : "Event not found";
                            throw new RegistrationApiException(
                                    status != null ? status : HttpStatus.BAD_GATEWAY, message);
                        }
                        return res.bodyTo(EventSummary.class);
                    });
            if (event == null) {
                throw new RegistrationApiException(HttpStatus.BAD_GATEWAY, "Event service returned no event data.");
            }
            return event;
        } catch (RegistrationApiException exception) {
            throw exception;
        } catch (RestClientException exception) {
            log.error("Failed to fetch event {} from event-service", eventId, exception);
            throw new RegistrationApiException(HttpStatus.BAD_GATEWAY, "Unable to reach the event service.");
        }
    }

    private EventSummary fetchEventQuietly(UUID eventId) {
        try {
            return fetchEventRequired(eventId);
        } catch (RuntimeException exception) {
            log.warn("Unable to enrich registration with event {} details", eventId, exception);
            return null;
        }
    }

    private void requireCoordinator(UUID clubId, UUID userId, String token) {
        String checkUrl = clubServiceUrl + "/internal/clubs/" + clubId + "/coordinators/" + userId + "/check";
        try {
            CoordinatorCheckResponse result = restClient.get()
                    .uri(checkUrl)
                    .header("Authorization", "Bearer " + token)
                    .retrieve()
                    .body(CoordinatorCheckResponse.class);
            if (result == null) {
                throw new RegistrationApiException(HttpStatus.BAD_GATEWAY, "The club service returned no coordinator verification.");
            }
            if (!result.isCoordinator()) {
                throw new RegistrationApiException(
                        HttpStatus.FORBIDDEN, "Only this club's coordinator or an administrator can view participants.");
            }
        } catch (RegistrationApiException exception) {
            throw exception;
        } catch (RestClientException exception) {
            log.error("Failed to verify coordinator {} for club {}", userId, clubId, exception);
            throw new RegistrationApiException(HttpStatus.BAD_GATEWAY, "Unable to verify coordinator access with the club service.");
        }
    }

    private UserSummary fetchUserQuietly(UUID userId) {
        String url = userServiceUrl + "/internal/users/" + userId;
        try {
            return restClient.get()
                    .uri(url)
                    .header(INTERNAL_SECRET_HEADER, internalSecret)
                    .retrieve()
                    .body(UserSummary.class);
        } catch (RestClientException exception) {
            log.warn("Unable to fetch user {} details from user-service", userId, exception);
            return null;
        }
    }

    private RegistrationResponse toResponse(Registration registration, EventSummary event) {
        return new RegistrationResponse(
                registration.getId(),
                registration.getEventId(),
                registration.getUserId(),
                registration.getStatus(),
                registration.getRegisteredAt(),
                registration.getCancelledAt(),
                event);
    }

    private ParticipantResponse toParticipantResponse(Registration registration, UserSummary user) {
        return new ParticipantResponse(
                registration.getId(),
                registration.getUserId(),
                user != null ? user.name() : null,
                user != null ? user.email() : null,
                user != null ? user.department() : null,
                user != null ? user.semester() : null,
                registration.getStatus(),
                registration.getRegisteredAt());
    }
}
