package com.campusconnect.event.controller;

import com.campusconnect.event.dto.EventDtos.EventRequest;
import com.campusconnect.event.dto.EventDtos.EventResponse;
import com.campusconnect.event.service.EventService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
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
    public List<EventResponse> listPublishedEvents() {
        return eventService.listPublishedEvents();
    }

    @GetMapping("/events/admin")
    public List<EventResponse> listAllEventsForAdmin() {
        return eventService.listAllEventsForAdmin();
    }

    @GetMapping("/clubs/{clubId}/events")
    public List<EventResponse> listClubEvents(@PathVariable UUID clubId) {
        return eventService.listClubEvents(clubId);
    }

    @PostMapping("/clubs/{clubId}/events")
    @ResponseStatus(HttpStatus.CREATED)
    public EventResponse createEvent(
            @PathVariable UUID clubId, @Valid @RequestBody EventRequest request,
            @AuthenticationPrincipal Jwt jwt) {
        return eventService.createEvent(clubId, userId(jwt), jwt.getTokenValue(), request);
    }

    @PutMapping("/clubs/{clubId}/events/{eventId}")
    public EventResponse updateEvent(
            @PathVariable UUID clubId, @PathVariable UUID eventId,
            @Valid @RequestBody EventRequest request, @AuthenticationPrincipal Jwt jwt) {
        return eventService.updateEvent(
                clubId, eventId, userId(jwt), jwt.getTokenValue(), request);
    }

    @DeleteMapping("/clubs/{clubId}/events/{eventId}")
    public EventResponse cancelEvent(
            @PathVariable UUID clubId, @PathVariable UUID eventId,
            @AuthenticationPrincipal Jwt jwt) {
        return eventService.cancelEvent(clubId, eventId, userId(jwt), jwt.getTokenValue());
    }

    private UUID userId(Jwt jwt) {
        return UUID.fromString(jwt.getSubject());
    }
}
