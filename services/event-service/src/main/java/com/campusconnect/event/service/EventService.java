package com.campusconnect.event.service;

import com.campusconnect.event.dto.EventDtos.CoordinatorCheckResponse;
import com.campusconnect.event.dto.EventDtos.EventRequest;
import com.campusconnect.event.dto.EventDtos.EventResponse;
import com.campusconnect.event.entity.ClubEvent;
import com.campusconnect.event.entity.EventStatus;
import com.campusconnect.event.exception.EventApiException;
import com.campusconnect.event.repository.ClubEventRepository;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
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
    public List<EventResponse> listPublishedEvents() {
        return eventRepository.findAllByStatusAndStartsAtAfterOrderByStartsAtAsc(
                        EventStatus.PUBLISHED, Instant.now())
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<EventResponse> listClubEvents(UUID clubId) {
        return eventRepository.findAllByClubIdAndStatusAndStartsAtAfterOrderByStartsAtAsc(
                        clubId, EventStatus.PUBLISHED, Instant.now())
                .stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<EventResponse> listAllEventsForAdmin() {
        return eventRepository.findAllByOrderByCreatedAtDesc()
                .stream().map(this::toResponse).toList();
    }

    @Transactional
    public EventResponse createEvent(UUID clubId, UUID userId, String token, EventRequest request) {
        requireCoordinator(clubId, userId, token);
        validateTime(request);
        ClubEvent event = new ClubEvent();
        event.setClubId(clubId);
        event.setCreatedByUserId(userId);
        event.setStatus(EventStatus.PUBLISHED);
        updateFields(event, request);
        return toResponse(eventRepository.saveAndFlush(event));
    }

    @Transactional
    public EventResponse updateEvent(
            UUID clubId, UUID eventId, UUID userId, String token, EventRequest request) {
        requireCoordinator(clubId, userId, token);
        validateTime(request);
        ClubEvent event = findClubEvent(clubId, eventId);
        if (event.getStatus() == EventStatus.CANCELLED) {
            throw new EventApiException(HttpStatus.CONFLICT, "A cancelled event cannot be edited.");
        }
        updateFields(event, request);
        return toResponse(eventRepository.saveAndFlush(event));
    }

    @Transactional
    public EventResponse cancelEvent(UUID clubId, UUID eventId, UUID userId, String token) {
        requireCoordinator(clubId, userId, token);
        ClubEvent event = findClubEvent(clubId, eventId);
        event.setStatus(EventStatus.CANCELLED);
        return toResponse(eventRepository.saveAndFlush(event));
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
                throw new EventApiException(HttpStatus.BAD_GATEWAY, "The club service returned no coordinator verification.");
            }
            if (!result.isCoordinator()) {
                throw new EventApiException(HttpStatus.FORBIDDEN, "Only this club's coordinator can manage its events.");
            }
        } catch (RestClientException exception) {
            throw new EventApiException(HttpStatus.BAD_GATEWAY, "Unable to verify coordinator access with the club service.");
        }
    }

    private void validateTime(EventRequest request) {
        if (!request.endsAt().isAfter(request.startsAt())) {
            throw new EventApiException(HttpStatus.BAD_REQUEST, "Event end time must be after its start time.");
        }
        if (!request.startsAt().isAfter(Instant.now())) {
            throw new EventApiException(HttpStatus.BAD_REQUEST, "Event start time must be in the future.");
        }
    }

    private ClubEvent findClubEvent(UUID clubId, UUID eventId) {
        return eventRepository.findByIdAndClubId(eventId, clubId)
                .orElseThrow(() -> new EventApiException(HttpStatus.NOT_FOUND, "Event not found"));
    }

    private void updateFields(ClubEvent event, EventRequest request) {
        event.setTitle(request.title().trim());
        event.setDescription(request.description().trim());
        event.setLocation(request.location().trim());
        event.setStartsAt(request.startsAt());
        event.setEndsAt(request.endsAt());
    }

    private EventResponse toResponse(ClubEvent event) {
        return new EventResponse(
                event.getId(), event.getClubId(), event.getTitle(), event.getDescription(), event.getLocation(),
                event.getStartsAt(), event.getEndsAt(), event.getStatus(), event.getCreatedAt(),
                event.getUpdatedAt());
    }
}
