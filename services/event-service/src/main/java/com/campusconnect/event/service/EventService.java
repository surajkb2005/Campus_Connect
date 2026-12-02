package com.campusconnect.event.service;

import com.campusconnect.event.dto.EventDtos.CoordinatorCheckResponse;
import com.campusconnect.event.dto.EventDtos.EventApprovalRequest;
import com.campusconnect.event.dto.EventDtos.EventRequest;
import com.campusconnect.event.dto.EventDtos.EventResponse;
import com.campusconnect.event.dto.EventDtos.SeatMutationResponse;
import com.campusconnect.event.entity.ClubEvent;
import com.campusconnect.event.entity.EventStatus;
import com.campusconnect.event.exception.EventApiException;
import com.campusconnect.event.repository.ClubEventRepository;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Service
public class EventService {

    private final ClubEventRepository eventRepository;
    private final RestClient restClient;
    private final String clubServiceUrl;

    public EventService(
            ClubEventRepository eventRepository,
            RestClient.Builder restClientBuilder,
            @Value("${app.club-service-url:http://localhost:8082}") String clubServiceUrl) {
        this.eventRepository = eventRepository;
        this.restClient = restClientBuilder.build();
        this.clubServiceUrl = clubServiceUrl;
    }

    @Transactional(readOnly = true)
    public List<EventResponse> listPublishedEvents(
            String query, String category, UUID clubId, Instant from, Instant to) {
        Instant floor = from != null ? from : Instant.now();
        String normalizedQuery = normalizeFilter(query);
        String normalizedCategory = normalizeFilter(category);

        return eventRepository.findAllByStatusAndStartsAtAfterOrderByStartsAtAsc(EventStatus.PUBLISHED, floor)
                .stream()
                .filter(event -> clubId == null || event.getClubId().equals(clubId))
                .filter(event -> normalizedCategory == null
                        || event.getCategory().toLowerCase(Locale.ROOT).equals(normalizedCategory))
                .filter(event -> to == null || !event.getStartsAt().isAfter(to))
                .filter(event -> normalizedQuery == null
                        || event.getTitle().toLowerCase(Locale.ROOT).contains(normalizedQuery)
                        || event.getDescription().toLowerCase(Locale.ROOT).contains(normalizedQuery)
                        || event.getLocation().toLowerCase(Locale.ROOT).contains(normalizedQuery))
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public EventResponse getEvent(UUID eventId, UUID requesterId, boolean isAdmin, String token) {
        ClubEvent event = findEvent(eventId);
        if (event.getStatus() == EventStatus.PUBLISHED || isAdmin) {
            return toResponse(event);
        }
        if (requesterId != null && token != null && isCoordinator(event.getClubId(), requesterId, token)) {
            return toResponse(event);
        }
        throw new EventApiException(HttpStatus.NOT_FOUND, "Event not found");
    }

    @Transactional(readOnly = true)
    public EventResponse getEventInternal(UUID eventId) {
        return toResponse(findEvent(eventId));
    }

    @Transactional(readOnly = true)
    public List<EventResponse> listClubEvents(UUID clubId) {
        return eventRepository.findAllByClubIdAndStatusAndStartsAtAfterOrderByStartsAtAsc(
                        clubId, EventStatus.PUBLISHED, Instant.now())
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<EventResponse> listClubEventsForCoordinator(UUID clubId, UUID userId, boolean isAdmin, String token) {
        if (!isAdmin) {
            requireCoordinator(clubId, userId, token);
        }
        return eventRepository.findAllByClubIdOrderByCreatedAtDesc(clubId)
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<EventResponse> listAllEventsForAdmin(EventStatus status) {
        List<ClubEvent> events = status != null
                ? eventRepository.findAllByStatusOrderByCreatedAtDesc(status)
                : eventRepository.findAllByOrderByCreatedAtDesc();
        return events.stream().map(this::toResponse).toList();
    }

    @Transactional
    public EventResponse createEvent(UUID clubId, UUID userId, String token, EventRequest request) {
        requireCoordinator(clubId, userId, token);
        validateTimeAndCapacity(request);
        ClubEvent event = new ClubEvent();
        event.setClubId(clubId);
        event.setCreatedByUserId(userId);
        event.setRegisteredCount(0);
        event.setStatus(EventStatus.DRAFT);
        updateFields(event, request);
        return toResponse(eventRepository.saveAndFlush(event));
    }

    @Transactional
    public EventResponse updateEvent(
            UUID clubId, UUID eventId, UUID userId, String token, EventRequest request) {
        ClubEvent event = clubId != null ? findClubEvent(clubId, eventId) : findEvent(eventId);
        requireCoordinator(event.getClubId(), userId, token);
        if (event.getStatus() != EventStatus.DRAFT && event.getStatus() != EventStatus.REJECTED) {
            throw new EventApiException(
                    HttpStatus.CONFLICT, "Only draft or rejected events can be edited.");
        }
        validateTimeAndCapacity(request);
        updateFields(event, request);
        event.setStatus(EventStatus.DRAFT);
        return toResponse(eventRepository.saveAndFlush(event));
    }

    @Transactional
    public EventResponse submitEvent(UUID clubId, UUID eventId, UUID userId, String token) {
        ClubEvent event = clubId != null ? findClubEvent(clubId, eventId) : findEvent(eventId);
        requireCoordinator(event.getClubId(), userId, token);
        if (event.getStatus() != EventStatus.DRAFT && event.getStatus() != EventStatus.REJECTED) {
            throw new EventApiException(
                    HttpStatus.CONFLICT, "Only draft or rejected events can be submitted for approval.");
        }
        validateTimeValues(event.getStartsAt(), event.getEndsAt(), registrationDeadline(event));
        event.setStatus(EventStatus.PENDING);
        return toResponse(eventRepository.saveAndFlush(event));
    }

    @Transactional
    public EventResponse reviewEvent(UUID eventId, EventApprovalRequest request) {
        if (request.status() != EventStatus.PUBLISHED && request.status() != EventStatus.REJECTED) {
            throw new EventApiException(
                    HttpStatus.BAD_REQUEST, "An event can only be approved (PUBLISHED) or rejected (REJECTED).");
        }
        ClubEvent event = findEvent(eventId);
        if (event.getStatus() != EventStatus.PENDING) {
            throw new EventApiException(
                    HttpStatus.CONFLICT, "Only pending events can be reviewed.");
        }
        event.setStatus(request.status());
        return toResponse(eventRepository.saveAndFlush(event));
    }

    @Transactional
    public EventResponse cancelEvent(
            UUID clubId, UUID eventId, UUID userId, boolean isAdmin, String token) {
        ClubEvent event = clubId != null ? findClubEvent(clubId, eventId) : findEvent(eventId);
        if (!isAdmin) {
            requireCoordinator(event.getClubId(), userId, token);
        }
        if (event.getStatus() == EventStatus.CANCELLED || event.getStatus() == EventStatus.COMPLETED) {
            throw new EventApiException(HttpStatus.CONFLICT, "This event can no longer be cancelled.");
        }
        event.setStatus(EventStatus.CANCELLED);
        return toResponse(eventRepository.saveAndFlush(event));
    }

    @Transactional
    public SeatMutationResponse reserveSeat(UUID eventId) {
        Instant now = Instant.now();
        int updated = eventRepository.reserveSeat(eventId, now);
        ClubEvent event = findEvent(eventId);
        if (updated == 0) {
            if (event.getStatus() != EventStatus.PUBLISHED) {
                throw new EventApiException(HttpStatus.CONFLICT, "This event is not open for registration.");
            }
            if (!registrationDeadline(event).isAfter(now) || !event.getStartsAt().isAfter(now)) {
                throw new EventApiException(HttpStatus.CONFLICT, "Registration for this event has closed.");
            }
            if (event.getRegisteredCount() >= event.getCapacity()) {
                throw new EventApiException(HttpStatus.CONFLICT, "This event is already full.");
            }
            throw new EventApiException(HttpStatus.CONFLICT, "Unable to reserve a seat for this event.");
        }
        return new SeatMutationResponse(event.getId(), event.getCapacity(), event.getRegisteredCount());
    }

    @Transactional
    public SeatMutationResponse releaseSeat(UUID eventId) {
        findEvent(eventId);
        eventRepository.releaseSeat(eventId);
        ClubEvent refreshed = findEvent(eventId);
        return new SeatMutationResponse(refreshed.getId(), refreshed.getCapacity(), refreshed.getRegisteredCount());
    }

    @Scheduled(fixedDelay = 60_000)
    @Transactional
    public void completeEndedEvents() {
        eventRepository.completeEndedEvents(Instant.now());
    }

    private void requireCoordinator(UUID clubId, UUID userId, String token) {
        if (!isCoordinator(clubId, userId, token)) {
            throw new EventApiException(HttpStatus.FORBIDDEN, "Only this club's coordinator can manage its events.");
        }
    }

    private boolean isCoordinator(UUID clubId, UUID userId, String token) {
        String checkUrl = clubServiceUrl + "/internal/clubs/" + clubId + "/coordinators/" + userId + "/check";
        try {
            CoordinatorCheckResponse result = restClient.get()
                    .uri(checkUrl)
                    .header("Authorization", "Bearer " + token)
                    .retrieve()
                    .body(CoordinatorCheckResponse.class);
            if (result == null) {
                throw new EventApiException(HttpStatus.BAD_GATEWAY, "The club service returned no coordinator verification.");
            }
            return result.isCoordinator();
        } catch (RestClientException exception) {
            throw new EventApiException(HttpStatus.BAD_GATEWAY, "Unable to verify coordinator access with the club service.");
        }
    }

    private void validateTimeAndCapacity(EventRequest request) {
        if (request.capacity() < 1) {
            throw new EventApiException(HttpStatus.BAD_REQUEST, "Event capacity must be at least 1.");
        }
        validateTimeValues(request.startsAt(), request.endsAt(), request.registrationDeadline());
    }

    private void validateTimeValues(Instant startsAt, Instant endsAt, Instant registrationDeadline) {
        Instant now = Instant.now();
        if (!endsAt.isAfter(startsAt)) {
            throw new EventApiException(HttpStatus.BAD_REQUEST, "Event end time must be after its start time.");
        }
        if (!startsAt.isAfter(now)) {
            throw new EventApiException(HttpStatus.BAD_REQUEST, "Event start time must be in the future.");
        }
        if (!registrationDeadline.isBefore(startsAt)) {
            throw new EventApiException(
                    HttpStatus.BAD_REQUEST, "Registration deadline must be before the event start time.");
        }
        if (!registrationDeadline.isAfter(now)) {
            throw new EventApiException(
                    HttpStatus.BAD_REQUEST, "Registration deadline must be in the future.");
        }
    }

    private ClubEvent findEvent(UUID eventId) {
        return eventRepository.findById(eventId)
                .orElseThrow(() -> new EventApiException(HttpStatus.NOT_FOUND, "Event not found"));
    }

    private ClubEvent findClubEvent(UUID clubId, UUID eventId) {
        return eventRepository.findByIdAndClubId(eventId, clubId)
                .orElseThrow(() -> new EventApiException(HttpStatus.NOT_FOUND, "Event not found"));
    }

    private void updateFields(ClubEvent event, EventRequest request) {
        event.setTitle(request.title().trim());
        event.setDescription(request.description().trim());
        event.setCategory(request.category().trim());
        event.setLocation(request.location().trim());
        event.setStartsAt(request.startsAt());
        event.setEndsAt(request.endsAt());
        event.setRegistrationDeadline(request.registrationDeadline());
        event.setCapacity(request.capacity());
    }

    private String normalizeFilter(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed.toLowerCase(Locale.ROOT);
    }

    private EventResponse toResponse(ClubEvent event) {
        return new EventResponse(
                event.getId(),
                event.getClubId(),
                event.getTitle(),
                event.getDescription(),
                event.getCategory(),
                event.getLocation(),
                event.getStartsAt(),
                event.getEndsAt(),
                registrationDeadline(event),
                event.getCapacity(),
                event.getRegisteredCount(),
                event.getStatus(),
                event.getCreatedByUserId(),
                event.getCreatedAt(),
                event.getUpdatedAt());
    }

    private Instant registrationDeadline(ClubEvent event) {
        return event.getRegistrationDeadline() != null
                ? event.getRegistrationDeadline()
                : event.getStartsAt().minusSeconds(1);
    }
}
