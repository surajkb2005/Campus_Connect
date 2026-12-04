package com.campusconnect.club.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.campusconnect.club.dto.PositionDtos.ApplicationRequest;
import com.campusconnect.club.dto.PositionDtos.PositionRequest;
import com.campusconnect.club.entity.Club;
import com.campusconnect.club.entity.ClubMembership;
import com.campusconnect.club.entity.ClubPosition;
import com.campusconnect.club.entity.ClubRole;
import com.campusconnect.club.entity.ClubStatus;
import com.campusconnect.club.entity.MembershipStatus;
import com.campusconnect.club.entity.PositionApplication;
import com.campusconnect.club.entity.PositionApplicationStatus;
import com.campusconnect.club.entity.PositionStatus;
import com.campusconnect.club.exception.ClubApiException;
import com.campusconnect.club.repository.ClubMembershipRepository;
import com.campusconnect.club.repository.ClubPositionRepository;
import com.campusconnect.club.repository.ClubRepository;
import com.campusconnect.club.repository.PositionApplicationRepository;
import java.util.List;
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
    void approvedMembersCanSeeOpenPositionsForApprovedClubs() {
        UUID clubId = UUID.randomUUID();
        UUID memberId = UUID.randomUUID();
        Club approvedClub = new Club();
        approvedClub.setStatus(ClubStatus.APPROVED);
        ClubPosition opening = new ClubPosition();
        opening.setClubId(clubId);
        opening.setTitle("Events lead");
        opening.setDescription("Organize club events.");
        opening.setStatus(PositionStatus.OPEN);
        when(clubRepository.findByIdAndStatus(clubId, ClubStatus.APPROVED))
                .thenReturn(Optional.of(approvedClub));
        when(membershipRepository.existsByClubIdAndUserIdAndStatus(
                clubId, memberId, MembershipStatus.APPROVED))
                .thenReturn(true);
        when(positionRepository.findAllByClubIdAndStatusOrderByCreatedAtDesc(clubId, PositionStatus.OPEN))
                .thenReturn(List.of(opening));

        var result = positionService.listOpenPositions(clubId, memberId, false);

        assertEquals(1, result.size());
        assertEquals("Events lead", result.get(0).title());
        assertEquals(PositionStatus.OPEN, result.get(0).status());
    }

    @Test
    void nonMembersCannotViewOrApplyForClubPositions() {
        UUID clubId = UUID.randomUUID();
        UUID positionId = UUID.randomUUID();
        UUID nonMemberId = UUID.randomUUID();
        Club approvedClub = new Club();
        approvedClub.setStatus(ClubStatus.APPROVED);
        when(clubRepository.findByIdAndStatus(clubId, ClubStatus.APPROVED))
                .thenReturn(Optional.of(approvedClub));
        when(membershipRepository.existsByClubIdAndUserIdAndStatus(
                clubId, nonMemberId, MembershipStatus.APPROVED))
                .thenReturn(false);

        ClubApiException listEx = assertThrows(
                ClubApiException.class,
                () -> positionService.listOpenPositions(clubId, nonMemberId, false));
        ClubApiException applyEx = assertThrows(
                ClubApiException.class,
                () -> positionService.apply(
                        clubId, positionId, nonMemberId, new ApplicationRequest("I want to help")));

        assertEquals(HttpStatus.FORBIDDEN, listEx.getStatus());
        assertEquals(HttpStatus.FORBIDDEN, applyEx.getStatus());
        verify(applicationRepository, never()).saveAndFlush(any(PositionApplication.class));
    }

    @Test
    void approvedMemberCanApplyForOpenPosition() {
        UUID clubId = UUID.randomUUID();
        UUID positionId = UUID.randomUUID();
        UUID memberId = UUID.randomUUID();
        Club approvedClub = new Club();
        approvedClub.setStatus(ClubStatus.APPROVED);
        ClubPosition opening = new ClubPosition();
        opening.setClubId(clubId);
        opening.setTitle("Design Lead");
        opening.setStatus(PositionStatus.OPEN);

        when(clubRepository.findByIdAndStatus(clubId, ClubStatus.APPROVED))
                .thenReturn(Optional.of(approvedClub));
        when(membershipRepository.existsByClubIdAndUserIdAndStatus(
                clubId, memberId, MembershipStatus.APPROVED))
                .thenReturn(true);
        when(positionRepository.findByIdAndClubId(positionId, clubId)).thenReturn(Optional.of(opening));
        when(applicationRepository.findByPositionIdAndUserId(positionId, memberId)).thenReturn(Optional.empty());
        when(applicationRepository.saveAndFlush(any(PositionApplication.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var result = positionService.apply(
                clubId, positionId, memberId, new ApplicationRequest("I run club graphics."));

        assertEquals(PositionApplicationStatus.PENDING, result.status());
        assertEquals("I run club graphics.", result.statement());
    }

    @Test
    void eligibleOpenPositionsAreEmptyUntilMembershipIsApproved() {
        UUID userId = UUID.randomUUID();
        when(membershipRepository.findAllByUserIdAndStatusOrderByRequestedAtDesc(
                userId, MembershipStatus.APPROVED))
                .thenReturn(List.of());

        assertTrue(positionService.listEligibleOpenPositions(userId).isEmpty());

        UUID clubId = UUID.randomUUID();
        ClubMembership approvedMembership = new ClubMembership();
        approvedMembership.setClubId(clubId);
        approvedMembership.setUserId(userId);
        approvedMembership.setStatus(MembershipStatus.APPROVED);

        Club club = org.mockito.Mockito.mock(Club.class);
        when(club.getId()).thenReturn(clubId);
        when(club.getName()).thenReturn("Robotics");
        when(club.getStatus()).thenReturn(ClubStatus.APPROVED);

        ClubPosition opening = new ClubPosition();
        opening.setClubId(clubId);
        opening.setTitle("Hardware Lead");
        opening.setDescription("Manage hardware kits.");
        opening.setStatus(PositionStatus.OPEN);

        when(membershipRepository.findAllByUserIdAndStatusOrderByRequestedAtDesc(
                userId, MembershipStatus.APPROVED))
                .thenReturn(List.of(approvedMembership));
        when(clubRepository.findAllById(List.of(clubId))).thenReturn(List.of(club));
        when(positionRepository.findAllByClubIdInAndStatusOrderByCreatedAtDesc(
                any(), org.mockito.ArgumentMatchers.eq(PositionStatus.OPEN)))
                .thenReturn(List.of(opening));

        var eligible = positionService.listEligibleOpenPositions(userId);
        assertEquals(1, eligible.size());
        assertEquals("Robotics", eligible.get(0).clubName());
        assertEquals("Hardware Lead", eligible.get(0).title());
    }
}
