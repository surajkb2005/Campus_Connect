package com.campusconnect.registration.repository;

import com.campusconnect.registration.entity.Registration;
import com.campusconnect.registration.entity.RegistrationStatus;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RegistrationRepository extends JpaRepository<Registration, UUID> {
    Optional<Registration> findByEventIdAndUserId(UUID eventId, UUID userId);

    List<Registration> findAllByUserIdOrderByRegisteredAtDesc(UUID userId);

    List<Registration> findAllByEventIdAndStatusOrderByRegisteredAtAsc(UUID eventId, RegistrationStatus status);
}
