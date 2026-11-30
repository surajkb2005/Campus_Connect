package com.campusconnect.club.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.campusconnect.club.dto.PositionDtos.PositionRequest;
import com.campusconnect.club.entity.Club;
import com.campusconnect.club.entity.ClubPosition;
import com.campusconnect.club.entity.ClubRole;
import com.campusconnect.club.entity.ClubStatus;
import com.campusconnect.club.entity.MembershipStatus;
import com.campusconnect.club.entity.PositionStatus;
import com.campusconnect.club.exception.ClubApiException;
import com.campusconnect.club.repository.ClubMembershipRepository;
import com.campusconnect.club.repository.ClubPositionRepository;
import com.campusconnect.club.repository.ClubRepository;
import com.campusconnect.club.repository.PositionApplicationRepository;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class PositionServiceTest {

    private ClubRepository clubRepository;
    private ClubMembershipRepository membershipRepository;
    private ClubPositionRepository positionRepository;
    private PositionApplicationRepository applicationRepository;
    private PositionService positionService;

    @BeforeEach
    void setUp() {
        clubRepository = org.mockito.Mockito.mock(ClubRepository.class);
        membershipRepository = org.mockito.Mockito.mock(ClubMembershipRepository.class);
        positionRepository = org.mockito.Mockito.mock(ClubPositionRepository.class);
        applicationRepository = org.mockito.Mockito.mock(PositionApplicationRepository.class);
        positionService = new PositionService(
                clubRepository, membershipRepository, positionRepository, applicationRepository);
    }

    @Test
    void onlyCoordinatorCanPublishAnOpening() {
        UUID clubId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        when(membershipRepository.existsByClubIdAndUserIdAndClubRoleAndStatus(
                clubId, userId, ClubRole.COORDINATOR, MembershipStatus.APPROVED))
                .thenReturn(false);

        ClubApiException exception = assertThrows(
                ClubApiException.class,
                () -> positionService.createPosition(
                        clubId, userId, new PositionRequest("Designer", "Create visual assets")));

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatus());
        verify(positionRepository, never()).saveAndFlush(any(ClubPosition.class));
    }

    @Test
    void studentsCanSeeOnlyOpenPositionsForApprovedClubs() {
        UUID clubId = UUID.randomUUID();
        Club approvedClub = new Club();
        approvedClub.setStatus(ClubStatus.APPROVED);
        ClubPosition opening = new ClubPosition();
        opening.setClubId(clubId);
        opening.setTitle("Events lead");
        opening.setDescription("Organize club events.");
        opening.setStatus(PositionStatus.OPEN);
        when(clubRepository.findByIdAndStatus(clubId, ClubStatus.APPROVED))
                .thenReturn(Optional.of(approvedClub));
        when(positionRepository.findAllByClubIdAndStatusOrderByCreatedAtDesc(clubId, PositionStatus.OPEN))
                .thenReturn(java.util.List.of(opening));

        var result = positionService.listOpenPositions(clubId);

        assertEquals(1, result.size());
        assertEquals("Events lead", result.get(0).title());
        assertEquals(PositionStatus.OPEN, result.get(0).status());
    }
}
