package com.campusconnect.club.repository;

import com.campusconnect.club.entity.Club;
import com.campusconnect.club.entity.ClubStatus;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ClubRepository extends JpaRepository<Club, UUID> {
    List<Club> findAllByOrderByCreatedAtDesc();
    List<Club> findAllByStatusOrderByCreatedAtDesc(ClubStatus status);
    Optional<Club> findByIdAndStatus(UUID id, ClubStatus status);
}
