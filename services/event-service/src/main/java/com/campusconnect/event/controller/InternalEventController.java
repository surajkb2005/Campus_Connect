package com.campusconnect.event.controller;

import com.campusconnect.event.dto.EventDtos.EventResponse;
import com.campusconnect.event.dto.EventDtos.SeatMutationResponse;
import com.campusconnect.event.exception.EventApiException;
import com.campusconnect.event.service.EventService;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/internal/events")
public class InternalEventController {

    private final EventService eventService;
    private final String internalSecret;

    public InternalEventController(
            EventService eventService,
            @Value("${app.internal-secret:dev-only-campusconnect-internal-secret}") String internalSecret) {
        this.eventService = eventService;
        this.internalSecret = internalSecret;
    }

    @GetMapping("/{eventId}")
    public EventResponse getEvent(
            @PathVariable UUID eventId,
            @RequestHeader(value = "X-Internal-Secret", required = false) String secret) {
        requireInternalSecret(secret);
        return eventService.getEventInternal(eventId);
    }

    @PostMapping("/{eventId}/reserve-seat")
    public SeatMutationResponse reserveSeat(
            @PathVariable UUID eventId,
            @RequestHeader(value = "X-Internal-Secret", required = false) String secret) {
        requireInternalSecret(secret);
        return eventService.reserveSeat(eventId);
    }

    @PostMapping("/{eventId}/release-seat")
    public SeatMutationResponse releaseSeat(
            @PathVariable UUID eventId,
            @RequestHeader(value = "X-Internal-Secret", required = false) String secret) {
        requireInternalSecret(secret);
        return eventService.releaseSeat(eventId);
    }

    private void requireInternalSecret(String provided) {
        if (provided == null || !MessageDigest.isEqual(
                internalSecret.getBytes(StandardCharsets.UTF_8),
                provided.getBytes(StandardCharsets.UTF_8))) {
            throw new EventApiException(HttpStatus.FORBIDDEN, "Internal service access denied.");
        }
    }
}
