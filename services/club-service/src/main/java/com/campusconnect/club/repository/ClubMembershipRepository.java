package com.campusconnect.club.repository;

import com.campusconnect.club.entity.ClubMembership;
import com.campusconnect.club.entity.ClubRole;
import com.campusconnect.club.entity.MembershipStatus;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ClubMembershipRepository extends JpaRepository<ClubMembership, UUID> {
    Optional<ClubMembership> findByClubIdAndUserId(UUID clubId, UUID userId);

    List<ClubMembership> findAllByClubIdAndStatusOrderByRequestedAtAsc(
            UUID clubId, MembershipStatus status);

    List<ClubMembership> findAllByClubIdAndStatusAndClubRoleOrderByRequestedAtAsc(
            UUID clubId, MembershipStatus status, ClubRole clubRole);

    List<ClubMembership> findAllByUserIdOrderByRequestedAtDesc(UUID userId);

    List<ClubMembership> findAllByUserIdAndStatusOrderByRequestedAtDesc(
            UUID userId, MembershipStatus status);

    List<ClubMembership> findAllByClubIdInAndClubRoleAndStatus(
            Collection<UUID> clubIds, ClubRole clubRole, MembershipStatus status);

    boolean existsByClubIdAndUserIdAndStatus(
            UUID clubId, UUID userId, MembershipStatus status);

    boolean existsByClubIdAndUserIdAndClubRoleAndStatus(
            UUID clubId, UUID userId, ClubRole clubRole, MembershipStatus status);
}
