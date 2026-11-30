package com.campusconnect.event.repository;

import com.campusconnect.event.entity.ClubEvent;
import com.campusconnect.event.entity.EventStatus;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ClubEventRepository extends JpaRepository<ClubEvent, UUID> {
    List<ClubEvent> findAllByClubIdAndStatusAndStartsAtAfterOrderByStartsAtAsc(
            UUID clubId, EventStatus status, Instant startsAt);
    List<ClubEvent> findAllByStatusAndStartsAtAfterOrderByStartsAtAsc(
            EventStatus status, Instant startsAt);
    List<ClubEvent> findAllByOrderByCreatedAtDesc();
    Optional<ClubEvent> findByIdAndClubId(UUID id, UUID clubId);
}
