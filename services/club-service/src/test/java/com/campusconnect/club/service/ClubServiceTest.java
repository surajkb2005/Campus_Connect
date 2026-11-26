package com.campusconnect.club.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.times;

import com.campusconnect.club.dto.ClubDtos.ClubRequest;
import com.campusconnect.club.dto.ClubDtos.ClubApprovalRequest;
import com.campusconnect.club.dto.ClubDtos.MembershipReviewRequest;
import com.campusconnect.club.entity.Club;
import com.campusconnect.club.entity.ClubMembership;
import com.campusconnect.club.entity.ClubRole;
import com.campusconnect.club.entity.ClubStatus;
import com.campusconnect.club.entity.MembershipStatus;
import com.campusconnect.club.exception.ClubApiException;
import com.campusconnect.club.repository.ClubMembershipRepository;
import com.campusconnect.club.repository.ClubRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class ClubServiceTest {

    private ClubRepository clubRepository;
    private ClubMembershipRepository membershipRepository;
    private ClubService clubService;

    @BeforeEach
    void setUp() {
        clubRepository = org.mockito.Mockito.mock(ClubRepository.class);
        membershipRepository = org.mockito.Mockito.mock(ClubMembershipRepository.class);
        clubService = new ClubService(clubRepository, membershipRepository);
    }

    @Test
    void clubRequestsStartAsPending() {
        UUID creatorId = UUID.randomUUID();
        ClubRequest request = new ClubRequest(" Robotics ", " Build things ", " Technical ", null);
        when(clubRepository.saveAndFlush(any(Club.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        var response = clubService.createClub(request, creatorId);

        assertEquals(ClubStatus.PENDING, response.status());
        assertEquals(creatorId, response.createdByUserId());
        assertEquals("Robotics", response.name());
    }

    @Test
    void approvingClubAssignsItsInitialCoordinator() {
        UUID clubId = UUID.randomUUID();
        UUID coordinatorId = UUID.randomUUID();
        Club club = new Club();
        club.setStatus(ClubStatus.PENDING);
        when(clubRepository.findById(clubId)).thenReturn(Optional.of(club));
        when(clubRepository.saveAndFlush(club)).thenReturn(club);

        var response = clubService.reviewClub(
                clubId, new ClubApprovalRequest(ClubStatus.APPROVED, coordinatorId));

        assertEquals(ClubStatus.APPROVED, response.status());
        assertEquals(coordinatorId, response.coordinatorUserId());
        verify(membershipRepository, times(1)).save(any(ClubMembership.class));
    }

    @Test
    void coordinatorCannotReviewMembershipForAnotherClub() {
        UUID clubId = UUID.randomUUID();
        UUID otherClubId = UUID.randomUUID();
        UUID coordinatorId = UUID.randomUUID();
        UUID membershipId = UUID.randomUUID();
        ClubMembership membership = new ClubMembership();
        membership.setClubId(otherClubId);
        membership.setUserId(UUID.randomUUID());
        membership.setClubRole(ClubRole.MEMBER);
        membership.setStatus(MembershipStatus.PENDING);

        when(membershipRepository.existsByClubIdAndUserIdAndClubRoleAndStatus(
                clubId, coordinatorId, ClubRole.COORDINATOR, MembershipStatus.APPROVED))
                .thenReturn(true);
        when(membershipRepository.findById(membershipId)).thenReturn(Optional.of(membership));

        ClubApiException exception = assertThrows(
                ClubApiException.class,
                () -> clubService.reviewMembership(
                        clubId, membershipId, coordinatorId,
                        new MembershipReviewRequest(MembershipStatus.APPROVED)));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatus());
        verify(membershipRepository, never()).save(any(ClubMembership.class));
    }

    @Test
    void rejectedMemberCanSubmitANewRequest() {
        UUID clubId = UUID.randomUUID();
        UUID studentId = UUID.randomUUID();
        Club approvedClub = new Club();
        approvedClub.setStatus(ClubStatus.APPROVED);
        ClubMembership existing = new ClubMembership();
        existing.setClubId(clubId);
        existing.setUserId(studentId);
        existing.setClubRole(ClubRole.MEMBER);
        existing.setStatus(MembershipStatus.REJECTED);
        existing.setRequestedAt(Instant.parse("2025-01-01T00:00:00Z"));

        when(clubRepository.findByIdAndStatus(clubId, ClubStatus.APPROVED))
                .thenReturn(Optional.of(approvedClub));
        when(membershipRepository.findByClubIdAndUserId(clubId, studentId))
                .thenReturn(Optional.of(existing));
        when(membershipRepository.saveAndFlush(existing)).thenReturn(existing);

        var response = clubService.requestMembership(clubId, studentId);

        assertEquals(MembershipStatus.PENDING, response.status());
        assertEquals(ClubRole.MEMBER, response.clubRole());
        verify(membershipRepository).saveAndFlush(existing);
    }

    @Test
    void studentCanReadTheirOwnMembershipStatus() {
        UUID userId = UUID.randomUUID();
        UUID clubId = UUID.randomUUID();
        ClubMembership membership = new ClubMembership();
        membership.setClubId(clubId);
        membership.setUserId(userId);
        membership.setClubRole(ClubRole.MEMBER);
        membership.setStatus(MembershipStatus.APPROVED);
        Club club = org.mockito.Mockito.mock(Club.class);
        when(club.getId()).thenReturn(clubId);
        when(club.getName()).thenReturn("Robotics");
        when(club.getCategory()).thenReturn("Technical");
        when(club.getStatus()).thenReturn(ClubStatus.APPROVED);
        when(membershipRepository.findAllByUserIdOrderByRequestedAtDesc(userId))
                .thenReturn(List.of(membership));
        when(clubRepository.findAllById(List.of(clubId))).thenReturn(List.of(club));

        var responses = clubService.listMyMemberships(userId);

        assertEquals(1, responses.size());
        assertEquals(clubId, responses.get(0).clubId());
        assertEquals("Robotics", responses.get(0).clubName());
        assertEquals(MembershipStatus.APPROVED, responses.get(0).status());
    }
}
