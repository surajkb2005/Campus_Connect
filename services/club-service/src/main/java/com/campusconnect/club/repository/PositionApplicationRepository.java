package com.campusconnect.club.repository;

import com.campusconnect.club.entity.PositionApplication;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PositionApplicationRepository extends JpaRepository<PositionApplication, UUID> {
    Optional<PositionApplication> findByPositionIdAndUserId(UUID positionId, UUID userId);
    List<PositionApplication> findAllByPositionIdOrderByAppliedAtAsc(UUID positionId);
    List<PositionApplication> findAllByUserIdOrderByAppliedAtDesc(UUID userId);
    Optional<PositionApplication> findByIdAndPositionId(UUID id, UUID positionId);
}
