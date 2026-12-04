package com.campusconnect.club.repository;

import com.campusconnect.club.entity.ClubPosition;
import com.campusconnect.club.entity.PositionStatus;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ClubPositionRepository extends JpaRepository<ClubPosition, UUID> {
    List<ClubPosition> findAllByClubIdAndStatusOrderByCreatedAtDesc(UUID clubId, PositionStatus status);
    List<ClubPosition> findAllByClubIdInAndStatusOrderByCreatedAtDesc(Collection<UUID> clubIds, PositionStatus status);
    List<ClubPosition> findAllByClubIdOrderByCreatedAtDesc(UUID clubId);
    Optional<ClubPosition> findByIdAndClubId(UUID id, UUID clubId);
}
