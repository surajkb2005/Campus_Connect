package com.campusconnect.event.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

import com.campusconnect.event.dto.EventDtos.EventRequest;
import com.campusconnect.event.exception.EventApiException;
import com.campusconnect.event.repository.ClubEventRepository;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class EventServiceTest {

    @Test
    void onlyVerifiedCoordinatorCanPublishClubEvents() {
        UUID clubId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        String checkUrl = "http://club-service/internal/clubs/" + clubId + "/coordinators/" + userId + "/check";
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo(checkUrl))
                .andExpect(header("Authorization", "Bearer user-token"))
                .andRespond(withSuccess("{\"isCoordinator\":false}", MediaType.APPLICATION_JSON));
        ClubEventRepository repository = org.mockito.Mockito.mock(ClubEventRepository.class);
        EventService service = new EventService(repository, builder, "http://club-service");
        EventRequest request = new EventRequest(
                "Club meeting", "Monthly meetup", "Room 1",
                Instant.now().plusSeconds(3600), Instant.now().plusSeconds(7200));

        EventApiException exception = assertThrows(
                EventApiException.class,
                () -> service.createEvent(clubId, userId, "user-token", request));

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatus());
        verify(repository, never()).saveAndFlush(any());
        server.verify();
    }
}
