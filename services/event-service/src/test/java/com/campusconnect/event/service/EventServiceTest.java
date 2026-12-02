package com.campusconnect.event.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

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
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

class EventServiceTest {

    @Test
    void onlyVerifiedCoordinatorCanCreateClubEvents() {
        UUID clubId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        String checkUrl = "http://club-service/internal/clubs/" + clubId + "/coordinators/" + userId + "/check";
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo(checkUrl))
                .andExpect(header("Authorization", "Bearer user-token"))
                .andRespond(withSuccess("{\"isCoordinator\":false}", MediaType.APPLICATION_JSON));
        ClubEventRepository repository = mock(ClubEventRepository.class);
        EventService service = new EventService(repository, builder, "http://club-service");
        EventRequest request = validEventRequest();

        EventApiException exception = assertThrows(
                EventApiException.class,
                () -> service.createEvent(clubId, userId, "user-token", request));

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatus());
        verify(repository, never()).saveAndFlush(any());
        server.verify();
    }

    @Test
    void coordinatorCreatesDraftThenSubmitsAndAdminApproves() {
        UUID clubId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        UUID eventId = UUID.randomUUID();
        String checkUrl = "http://club-service/internal/clubs/" + clubId + "/coordinators/" + userId + "/check";
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo(checkUrl))
                .andRespond(withSuccess("{\"isCoordinator\":true}", MediaType.APPLICATION_JSON));
        server.expect(requestTo(checkUrl))
                .andRespond(withSuccess("{\"isCoordinator\":true}", MediaType.APPLICATION_JSON));

        ClubEventRepository repository = mock(ClubEventRepository.class);
        when(repository.saveAndFlush(any())).thenAnswer(invocation -> invocation.getArgument(0));
        EventService service = new EventService(repository, builder, "http://club-service");

        EventResponse draft = service.createEvent(clubId, userId, "user-token", validEventRequest());
        assertEquals(EventStatus.DRAFT, draft.status());

        ClubEvent stored = toEntity(clubId, userId, EventStatus.DRAFT);
        when(repository.findByIdAndClubId(eventId, clubId)).thenReturn(Optional.of(stored));
        EventResponse pending = service.submitEvent(clubId, eventId, userId, "user-token");
        assertEquals(EventStatus.PENDING, pending.status());

        when(repository.findById(eventId)).thenReturn(Optional.of(stored));
        EventResponse published = service.reviewEvent(eventId, new EventApprovalRequest(EventStatus.PUBLISHED));
        assertEquals(EventStatus.PUBLISHED, published.status());
        server.verify();
    }

    @Test
    void reserveSeatRejectsFullPublishedEvent() {
        UUID eventId = UUID.randomUUID();
        ClubEvent fullEvent = toEntity(UUID.randomUUID(), UUID.randomUUID(), EventStatus.PUBLISHED);
        fullEvent.setCapacity(10);
        fullEvent.setRegisteredCount(10);

        ClubEventRepository repository = mock(ClubEventRepository.class);
        when(repository.reserveSeat(any(), any())).thenReturn(0);
        when(repository.findById(eventId)).thenReturn(Optional.of(fullEvent));

        EventService service = new EventService(repository, RestClient.builder(), "http://club-service");
        EventApiException exception = assertThrows(
                EventApiException.class,
                () -> service.reserveSeat(eventId));

        assertEquals(HttpStatus.CONFLICT, exception.getStatus());
        assertEquals("This event is already full.", exception.getMessage());
    }

    @Test
    void reserveSeatSucceedsWhenAtomicUpdateMatches() {
        UUID eventId = UUID.randomUUID();
        ClubEvent updatedEvent = toEntity(UUID.randomUUID(), UUID.randomUUID(), EventStatus.PUBLISHED);
        updatedEvent.setCapacity(20);
        updatedEvent.setRegisteredCount(1);

        ClubEventRepository repository = mock(ClubEventRepository.class);
        when(repository.reserveSeat(any(), any())).thenReturn(1);
        when(repository.findById(eventId)).thenReturn(Optional.of(updatedEvent));

        EventService service = new EventService(repository, RestClient.builder(), "http://club-service");
        SeatMutationResponse response = service.reserveSeat(eventId);

        assertEquals(1, response.registeredCount());
        assertEquals(20, response.capacity());
    }

    @Test
    void legacyEventsUseADeadlineJustBeforeTheirStartTime() {
        Instant startsAt = Instant.now().plusSeconds(7200);
        ClubEvent event = toEntity(UUID.randomUUID(), UUID.randomUUID(), EventStatus.PUBLISHED);
        event.setStartsAt(startsAt);
        event.setRegistrationDeadline(null);

        ClubEventRepository repository = mock(ClubEventRepository.class);
        when(repository.findAllByStatusAndStartsAtAfterOrderByStartsAtAsc(
                        eq(EventStatus.PUBLISHED), any(Instant.class)))
                .thenReturn(List.of(event));

        EventService service = new EventService(repository, RestClient.builder(), "http://club-service");
        List<EventResponse> response = service.listPublishedEvents(null, null, null, null, null);

        assertEquals(startsAt.minusSeconds(1), response.get(0).registrationDeadline());
    }

    private EventRequest validEventRequest() {
        Instant now = Instant.now();
        return new EventRequest(
                "Hackathon",
                "Annual coding event",
                "Technical",
                "Main Auditorium",
                now.plusSeconds(7200),
                now.plusSeconds(14400),
                now.plusSeconds(3600),
                50);
    }

    private ClubEvent toEntity(UUID clubId, UUID userId, EventStatus status) {
        Instant now = Instant.now();
        ClubEvent event = new ClubEvent();
        event.setClubId(clubId);
        event.setCreatedByUserId(userId);
        event.setTitle("Hackathon");
        event.setDescription("Annual coding event");
        event.setCategory("Technical");
        event.setLocation("Main Auditorium");
        event.setStartsAt(now.plusSeconds(7200));
        event.setEndsAt(now.plusSeconds(14400));
        event.setRegistrationDeadline(now.plusSeconds(3600));
        event.setCapacity(50);
        event.setRegisteredCount(0);
        event.setStatus(status);
        return event;
    }
}
