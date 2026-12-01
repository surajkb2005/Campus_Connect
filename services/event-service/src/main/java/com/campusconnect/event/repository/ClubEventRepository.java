package com.campusconnect.event.repository;

import com.campusconnect.event.entity.ClubEvent;
import com.campusconnect.event.entity.EventStatus;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ClubEventRepository extends JpaRepository<ClubEvent, UUID> {

    List<ClubEvent> findAllByClubIdAndStatusAndStartsAtAfterOrderByStartsAtAsc(
            UUID clubId, EventStatus status, Instant startsAt);

    List<ClubEvent> findAllByClubIdOrderByCreatedAtDesc(UUID clubId);

    List<ClubEvent> findAllByStatusAndStartsAtAfterOrderByStartsAtAsc(
            EventStatus status, Instant startsAt);

    List<ClubEvent> findAllByOrderByCreatedAtDesc();

    List<ClubEvent> findAllByStatusOrderByCreatedAtDesc(EventStatus status);

    Optional<ClubEvent> findByIdAndClubId(UUID id, UUID clubId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            UPDATE ClubEvent e
            SET e.registeredCount = e.registeredCount + 1
            WHERE e.id = :eventId
              AND e.status = com.campusconnect.event.entity.EventStatus.PUBLISHED
              AND COALESCE(e.registrationDeadline, e.startsAt) > :now
              AND e.startsAt > :now
              AND e.registeredCount < e.capacity
            """)
    int reserveSeat(@Param("eventId") UUID eventId, @Param("now") Instant now);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            UPDATE ClubEvent e
            SET e.registeredCount = e.registeredCount - 1
            WHERE e.id = :eventId
              AND e.registeredCount > 0
            """)
    int releaseSeat(@Param("eventId") UUID eventId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            UPDATE ClubEvent e
            SET e.status = com.campusconnect.event.entity.EventStatus.COMPLETED
            WHERE e.status = com.campusconnect.event.entity.EventStatus.PUBLISHED
              AND e.endsAt <= :now
            """)
    int completeEndedEvents(@Param("now") Instant now);
}
