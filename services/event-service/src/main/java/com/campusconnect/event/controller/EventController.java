package com.campusconnect.event.controller;

import com.campusconnect.event.dto.EventDtos.CreateEventRequest;
import com.campusconnect.event.dto.EventDtos.EventApprovalRequest;
import com.campusconnect.event.dto.EventDtos.EventRequest;
import com.campusconnect.event.dto.EventDtos.EventResponse;
import com.campusconnect.event.entity.EventStatus;
import com.campusconnect.event.service.EventService;
import jakarta.validation.Valid;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class EventController {

    private final EventService eventService;

    public EventController(EventService eventService) {
        this.eventService = eventService;
    }

    @GetMapping("/events")
    public List<EventResponse> listPublishedEvents(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) UUID clubId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to) {
        return eventService.listPublishedEvents(q, category, clubId, from, to);
    }

    @GetMapping("/events/admin")
    public List<EventResponse> listAllEventsForAdmin(
            @RequestParam(required = false) EventStatus status) {
        return eventService.listAllEventsForAdmin(status);
    }

    @GetMapping("/events/{eventId}")
    public EventResponse getEvent(
            @PathVariable UUID eventId,
            @AuthenticationPrincipal Jwt jwt) {
        UUID requesterId = jwt != null ? userId(jwt) : null;
        boolean admin = jwt != null && isAdmin(jwt);
        String token = jwt != null ? jwt.getTokenValue() : null;
        return eventService.getEvent(eventId, requesterId, admin, token);
    }

    @PostMapping("/events")
    @ResponseStatus(HttpStatus.CREATED)
    public EventResponse createEventDirectly(
            @Valid @RequestBody CreateEventRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        EventRequest eventRequest = new EventRequest(
                request.title(),
                request.description(),
                request.category(),
                request.location(),
                request.startsAt(),
                request.endsAt(),
                request.registrationDeadline(),
                request.capacity());
        return eventService.createEvent(request.clubId(), userId(jwt), jwt.getTokenValue(), eventRequest);
    }

    @PutMapping("/events/{eventId}")
    public EventResponse updateEventDirectly(
            @PathVariable UUID eventId,
            @Valid @RequestBody EventRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return eventService.updateEvent(null, eventId, userId(jwt), jwt.getTokenValue(), request);
    }

    @PostMapping("/events/{eventId}/submit")
    public EventResponse submitEventDirectly(
            @PathVariable UUID eventId,
            @AuthenticationPrincipal Jwt jwt) {
        return eventService.submitEvent(null, eventId, userId(jwt), jwt.getTokenValue());
    }

    @PatchMapping("/events/{eventId}/approval")
    public EventResponse reviewEvent(
            @PathVariable UUID eventId,
            @Valid @RequestBody EventApprovalRequest request) {
        return eventService.reviewEvent(eventId, request);
    }

    @PatchMapping("/events/{eventId}/cancel")
    public EventResponse cancelEventDirectly(
            @PathVariable UUID eventId,
            @AuthenticationPrincipal Jwt jwt) {
        return eventService.cancelEvent(
                null, eventId, userId(jwt), isAdmin(jwt), jwt.getTokenValue());
    }

    @GetMapping("/clubs/{clubId}/events")
    public List<EventResponse> listClubEvents(@PathVariable UUID clubId) {
        return eventService.listClubEvents(clubId);
    }

    @GetMapping("/clubs/{clubId}/events/manage")
    public List<EventResponse> listClubEventsForCoordinator(
            @PathVariable UUID clubId,
            @AuthenticationPrincipal Jwt jwt) {
        return eventService.listClubEventsForCoordinator(
                clubId, userId(jwt), isAdmin(jwt), jwt.getTokenValue());
    }

    @PostMapping("/clubs/{clubId}/events")
    @ResponseStatus(HttpStatus.CREATED)
    public EventResponse createEvent(
            @PathVariable UUID clubId,
            @Valid @RequestBody EventRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return eventService.createEvent(clubId, userId(jwt), jwt.getTokenValue(), request);
    }

    @PutMapping("/clubs/{clubId}/events/{eventId}")
    public EventResponse updateEvent(
            @PathVariable UUID clubId,
            @PathVariable UUID eventId,
            @Valid @RequestBody EventRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return eventService.updateEvent(
                clubId, eventId, userId(jwt), jwt.getTokenValue(), request);
    }

    @PostMapping("/clubs/{clubId}/events/{eventId}/submit")
    public EventResponse submitClubEvent(
            @PathVariable UUID clubId,
            @PathVariable UUID eventId,
            @AuthenticationPrincipal Jwt jwt) {
        return eventService.submitEvent(clubId, eventId, userId(jwt), jwt.getTokenValue());
    }

    @DeleteMapping("/clubs/{clubId}/events/{eventId}")
    public EventResponse cancelEvent(
            @PathVariable UUID clubId,
            @PathVariable UUID eventId,
            @AuthenticationPrincipal Jwt jwt) {
        return eventService.cancelEvent(
                clubId, eventId, userId(jwt), isAdmin(jwt), jwt.getTokenValue());
    }

    private UUID userId(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }

    private boolean isAdmin(Jwt jwt) {
        return "ADMIN".equals(jwt.getClaimAsString("role"));
    }
}
