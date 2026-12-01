package com.campusconnect.registration.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import com.campusconnect.registration.dto.RegistrationDtos.ParticipantResponse;
import com.campusconnect.registration.dto.RegistrationDtos.RegistrationResponse;
import com.campusconnect.registration.entity.Registration;
import com.campusconnect.registration.entity.RegistrationStatus;
import com.campusconnect.registration.exception.RegistrationApiException;
import com.campusconnect.registration.repository.RegistrationRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

class RegistrationServiceTest {

    private static final String SECRET = "test-secret";

    @Test
    void duplicateConfirmedRegistrationIsRejectedBeforeCallingEventService() {
        UUID eventId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        Registration existing = new Registration();
        existing.setEventId(eventId);
        existing.setUserId(userId);
        existing.setStatus(RegistrationStatus.CONFIRMED);

        RegistrationRepository repository = mock(RegistrationRepository.class);
        when(repository.findByEventIdAndUserId(eventId, userId)).thenReturn(Optional.of(existing));

        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        RegistrationService service = new RegistrationService(
                repository, builder, "http://event-service", "http://club-service", "http://user-service", SECRET);

        RegistrationApiException ex = assertThrows(
                RegistrationApiException.class, () -> service.registerForEvent(eventId, userId));

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        verify(repository, never()).saveAndFlush(any());
        server.verify();
    }

    @Test
    void registrationCompensatesByReleasingSeatWhenPersistenceFails() {
        UUID eventId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();

        RegistrationRepository repository = mock(RegistrationRepository.class);
        when(repository.findByEventIdAndUserId(eventId, userId)).thenReturn(Optional.empty());
        when(repository.saveAndFlush(any())).thenThrow(new IllegalStateException("db write error"));

        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo("http://event-service/internal/events/" + eventId + "/reserve-seat"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("X-Internal-Secret", SECRET))
                .andRespond(withSuccess("{\"eventId\":\"" + eventId + "\",\"capacity\":20,\"registeredCount\":1}", MediaType.APPLICATION_JSON));
        server.expect(requestTo("http://event-service/internal/events/" + eventId + "/release-seat"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("X-Internal-Secret", SECRET))
                .andRespond(withSuccess("{\"eventId\":\"" + eventId + "\",\"capacity\":20,\"registeredCount\":0}", MediaType.APPLICATION_JSON));

        RegistrationService service = new RegistrationService(
                repository, builder, "http://event-service", "http://club-service", "http://user-service", SECRET);

        assertThrows(IllegalStateException.class, () -> service.registerForEvent(eventId, userId));
        server.verify();
    }

    @Test
    void fullEventPropagatesConflictFromEventService() {
        UUID eventId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();

        RegistrationRepository repository = mock(RegistrationRepository.class);
        when(repository.findByEventIdAndUserId(eventId, userId)).thenReturn(Optional.empty());

        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo("http://event-service/internal/events/" + eventId + "/reserve-seat"))
                .andRespond(withStatus(HttpStatus.CONFLICT)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body("{\"message\":\"This event is already full.\"}"));

        RegistrationService service = new RegistrationService(
                repository, builder, "http://event-service", "http://club-service", "http://user-service", SECRET);

        RegistrationApiException ex = assertThrows(
                RegistrationApiException.class, () -> service.registerForEvent(eventId, userId));

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        assertEquals("This event is already full.", ex.getMessage());
        verify(repository, never()).saveAndFlush(any());
        server.verify();
    }

    @Test
    void cancelReleasesSeatWhenEventHasNotStarted() {
        UUID eventId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        UUID clubId = UUID.randomUUID();
        Registration existing = new Registration();
        existing.setEventId(eventId);
        existing.setUserId(userId);
        existing.setStatus(RegistrationStatus.CONFIRMED);
        existing.setRegisteredAt(Instant.now().minusSeconds(600));

        RegistrationRepository repository = mock(RegistrationRepository.class);
        when(repository.findByEventIdAndUserId(eventId, userId)).thenReturn(Optional.of(existing));
        when(repository.saveAndFlush(any())).thenAnswer(invocation -> invocation.getArgument(0));

        Instant futureStart = Instant.now().plusSeconds(3600);
        String eventJson = "{\"id\":\"" + eventId + "\",\"clubId\":\"" + clubId + "\",\"title\":\"Demo\",\"category\":\"Tech\",\"location\":\"Hall\",\"startsAt\":\"" + futureStart + "\",\"endsAt\":\"" + futureStart.plusSeconds(3600) + "\",\"registrationDeadline\":\"" + futureStart.minusSeconds(600) + "\",\"capacity\":20,\"registeredCount\":1,\"status\":\"PUBLISHED\"}";

        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo("http://event-service/internal/events/" + eventId))
                .andRespond(withSuccess(eventJson, MediaType.APPLICATION_JSON));
        server.expect(requestTo("http://event-service/internal/events/" + eventId + "/release-seat"))
                .andExpect(method(HttpMethod.POST))
                .andRespond(withSuccess("{\"eventId\":\"" + eventId + "\",\"capacity\":20,\"registeredCount\":0}", MediaType.APPLICATION_JSON));
        server.expect(requestTo("http://event-service/internal/events/" + eventId))
                .andRespond(withSuccess(eventJson, MediaType.APPLICATION_JSON));

        RegistrationService service = new RegistrationService(
                repository, builder, "http://event-service", "http://club-service", "http://user-service", SECRET);

        RegistrationResponse cancelled = service.cancelRegistration(eventId, userId);
        assertEquals(RegistrationStatus.CANCELLED, cancelled.status());
        server.verify();
    }

    @Test
    void coordinatorCanViewEnrichedParticipantsList() {
        UUID eventId = UUID.randomUUID();
        UUID clubId = UUID.randomUUID();
        UUID coordId = UUID.randomUUID();
        UUID studentId = UUID.randomUUID();

        Registration reg = new Registration();
        reg.setEventId(eventId);
        reg.setUserId(studentId);
        reg.setStatus(RegistrationStatus.CONFIRMED);
        reg.setRegisteredAt(Instant.now());

        RegistrationRepository repository = mock(RegistrationRepository.class);
        when(repository.findAllByEventIdAndStatusOrderByRegisteredAtAsc(eventId, RegistrationStatus.CONFIRMED))
                .thenReturn(List.of(reg));

        Instant futureStart = Instant.now().plusSeconds(3600);
        String eventJson = "{\"id\":\"" + eventId + "\",\"clubId\":\"" + clubId + "\",\"title\":\"Demo\",\"category\":\"Tech\",\"location\":\"Hall\",\"startsAt\":\"" + futureStart + "\",\"endsAt\":\"" + futureStart.plusSeconds(3600) + "\",\"registrationDeadline\":\"" + futureStart.minusSeconds(600) + "\",\"capacity\":20,\"registeredCount\":1,\"status\":\"PUBLISHED\"}";

        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo("http://event-service/internal/events/" + eventId))
                .andRespond(withSuccess(eventJson, MediaType.APPLICATION_JSON));
        server.expect(requestTo("http://club-service/internal/clubs/" + clubId + "/coordinators/" + coordId + "/check"))
                .andExpect(header("Authorization", "Bearer coord-token"))
                .andRespond(withSuccess("{\"isCoordinator\":true}", MediaType.APPLICATION_JSON));
        server.expect(requestTo("http://user-service/internal/users/" + studentId))
                .andExpect(header("X-Internal-Secret", SECRET))
                .andRespond(withSuccess("{\"id\":\"" + studentId + "\",\"name\":\"Asha\",\"email\":\"asha@college.edu\",\"department\":\"CS\",\"semester\":5,\"globalRole\":\"STUDENT\"}", MediaType.APPLICATION_JSON));

        RegistrationService service = new RegistrationService(
                repository, builder, "http://event-service", "http://club-service", "http://user-service", SECRET);

        List<ParticipantResponse> participants = service.listEventParticipants(eventId, coordId, false, "coord-token");
        assertEquals(1, participants.size());
        assertEquals("Asha", participants.get(0).name());
        assertEquals("asha@college.edu", participants.get(0).email());
        server.verify();
    }
}
