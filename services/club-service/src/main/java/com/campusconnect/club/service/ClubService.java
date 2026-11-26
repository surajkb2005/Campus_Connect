package com.campusconnect.club.service;

import com.campusconnect.club.dto.ClubDtos.ClubApprovalRequest;
import com.campusconnect.club.dto.ClubDtos.ClubRequest;
import com.campusconnect.club.dto.ClubDtos.ClubResponse;
import com.campusconnect.club.dto.ClubDtos.MyMembershipResponse;
import com.campusconnect.club.dto.ClubDtos.MembershipResponse;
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
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ClubService {

    private final ClubRepository clubRepository;
    private final ClubMembershipRepository membershipRepository;

    public ClubService(ClubRepository clubRepository, ClubMembershipRepository membershipRepository) {
        this.clubRepository = clubRepository;
        this.membershipRepository = membershipRepository;
    }

    @Transactional
    public ClubResponse createClub(ClubRequest request, UUID creatorUserId) {
        Club club = new Club();
        club.setName(request.name().trim());
        club.setDescription(request.description().trim());
        club.setCategory(request.category().trim());
        club.setContactEmail(normalizeOptional(request.contactEmail()));
        club.setStatus(ClubStatus.PENDING);
        club.setCreatedByUserId(creatorUserId);
        Club savedClub = clubRepository.saveAndFlush(club);
        return toResponse(savedClub, null);
    }

    @Transactional(readOnly = true)
    public List<ClubResponse> listApprovedClubs() {
        List<Club> clubs = clubRepository.findAllByStatusOrderByCreatedAtDesc(ClubStatus.APPROVED);
        return toResponsesWithCoordinators(clubs);
    }

    @Transactional(readOnly = true)
    public List<ClubResponse> listPendingClubs() {
        List<Club> clubs = clubRepository.findAllByStatusOrderByCreatedAtDesc(ClubStatus.PENDING);
        return toResponsesWithCoordinators(clubs);
    }

    @Transactional(readOnly = true)
    public ClubResponse getApprovedClub(UUID clubId) {
        Club club = clubRepository.findByIdAndStatus(clubId, ClubStatus.APPROVED)
                .orElseThrow(() -> new ClubApiException(HttpStatus.NOT_FOUND, "Club not found"));
        return toResponse(club, findCoordinatorUserId(clubId));
    }

    @Transactional
    public ClubResponse reviewClub(UUID clubId, ClubApprovalRequest request) {
        if (request.status() == ClubStatus.PENDING) {
            throw new ClubApiException(HttpStatus.BAD_REQUEST, "A club can only be approved or rejected.");
        }
        Club club = findClub(clubId);
        if (club.getStatus() != ClubStatus.PENDING) {
            throw new ClubApiException(HttpStatus.CONFLICT, "Only pending club requests can be reviewed.");
        }

        UUID coordinatorUserId = request.coordinatorUserId();
        if (request.status() == ClubStatus.APPROVED && coordinatorUserId == null) {
            throw new ClubApiException(HttpStatus.BAD_REQUEST, "An initial coordinator is required for approval.");
        }
        if (request.status() == ClubStatus.REJECTED && coordinatorUserId != null) {
            throw new ClubApiException(HttpStatus.BAD_REQUEST, "A coordinator can only be assigned when approving a club.");
        }

        club.setStatus(request.status());
        if (request.status() == ClubStatus.APPROVED) {
            ClubMembership coordinator = newMembership(
                    clubId, coordinatorUserId, ClubRole.COORDINATOR, MembershipStatus.APPROVED);
            membershipRepository.save(coordinator);
        }
        Club savedClub = clubRepository.saveAndFlush(club);
        return toResponse(savedClub, request.status() == ClubStatus.APPROVED ? coordinatorUserId : null);
    }

    @Transactional
    public MembershipResponse requestMembership(UUID clubId, UUID userId) {
        findApprovedClubEntity(clubId);
        ClubMembership membership = membershipRepository.findByClubIdAndUserId(clubId, userId)
                .map(existing -> {
                    if (existing.getStatus() != MembershipStatus.REJECTED) {
                        throw new ClubApiException(HttpStatus.CONFLICT, "A membership record already exists for this club.");
                    }
                    existing.setStatus(MembershipStatus.PENDING);
                    existing.setRequestedAt(Instant.now());
                    return existing;
                })
                .orElseGet(() -> newMembership(clubId, userId, ClubRole.MEMBER, MembershipStatus.PENDING));
        return toMembershipResponse(membershipRepository.saveAndFlush(membership));
    }

    @Transactional(readOnly = true)
    public List<MembershipResponse> listMembershipRequests(UUID clubId, UUID coordinatorUserId) {
        requireCoordinator(clubId, coordinatorUserId);
        return membershipRepository.findAllByClubIdAndStatusAndClubRoleOrderByRequestedAtAsc(
                        clubId, MembershipStatus.PENDING, ClubRole.MEMBER)
                .stream()
                .map(this::toMembershipResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<MyMembershipResponse> listMyMemberships(UUID userId) {
        List<ClubMembership> memberships = membershipRepository.findAllByUserIdOrderByRequestedAtDesc(userId);
        if (memberships.isEmpty()) {
            return List.of();
        }

        List<UUID> clubIds = memberships.stream().map(ClubMembership::getClubId).distinct().toList();
        Map<UUID, Club> clubs = new java.util.HashMap<>();
        for (Club club : clubRepository.findAllById(clubIds)) {
            clubs.put(club.getId(), club);
        }
        return memberships.stream()
                .map(membership -> {
                    Club club = clubs.get(membership.getClubId());
                    if (club == null) {
                        throw new ClubApiException(
                                HttpStatus.INTERNAL_SERVER_ERROR,
                                "A membership record references a missing club.");
                    }
                    return new MyMembershipResponse(
                            membership.getId(), club.getId(), club.getName(), club.getCategory(),
                            club.getStatus(), membership.getClubRole(), membership.getStatus(),
                            membership.getRequestedAt(), membership.getUpdatedAt());
                })
                .toList();
    }

    @Transactional
    public MembershipResponse reviewMembership(
            UUID clubId, UUID membershipId, UUID coordinatorUserId, MembershipReviewRequest request) {
        requireCoordinator(clubId, coordinatorUserId);
        if (request.status() == MembershipStatus.PENDING) {
            throw new ClubApiException(HttpStatus.BAD_REQUEST, "A membership request can only be approved or rejected.");
        }
        ClubMembership membership = membershipRepository.findById(membershipId)
                .orElseThrow(() -> new ClubApiException(HttpStatus.NOT_FOUND, "Membership request not found"));
        if (!membership.getClubId().equals(clubId) || membership.getClubRole() != ClubRole.MEMBER) {
            throw new ClubApiException(HttpStatus.NOT_FOUND, "Membership request not found for this club.");
        }
        if (membership.getStatus() != MembershipStatus.PENDING) {
            throw new ClubApiException(HttpStatus.CONFLICT, "Only pending membership requests can be reviewed.");
        }
        membership.setStatus(request.status());
        return toMembershipResponse(membershipRepository.saveAndFlush(membership));
    }

    @Transactional(readOnly = true)
    public List<MembershipResponse> listMembers(UUID clubId, UUID requesterUserId, boolean admin) {
        findApprovedClubEntity(clubId);
        if (!admin) {
            requireCoordinator(clubId, requesterUserId);
        }
        return membershipRepository.findAllByClubIdAndStatusOrderByRequestedAtAsc(
                        clubId, MembershipStatus.APPROVED)
                .stream()
                .map(this::toMembershipResponse)
                .toList();
    }

    @Transactional
    public ClubResponse updateClub(UUID clubId, UUID coordinatorUserId, ClubRequest request) {
        requireCoordinator(clubId, coordinatorUserId);
        Club club = findApprovedClubEntity(clubId);
        club.setName(request.name().trim());
        club.setDescription(request.description().trim());
        club.setCategory(request.category().trim());
        club.setContactEmail(normalizeOptional(request.contactEmail()));
        return toResponse(clubRepository.saveAndFlush(club), coordinatorUserId);
    }

    @Transactional(readOnly = true)
    public boolean isCoordinator(UUID clubId, UUID userId) {
        return membershipRepository.existsByClubIdAndUserIdAndClubRoleAndStatus(
                clubId, userId, ClubRole.COORDINATOR, MembershipStatus.APPROVED);
    }

    private void requireCoordinator(UUID clubId, UUID userId) {
        if (!isCoordinator(clubId, userId)) {
            throw new ClubApiException(HttpStatus.FORBIDDEN, "You are not the coordinator of this club.");
        }
    }

    private Club findClub(UUID clubId) {
        return clubRepository.findById(clubId)
                .orElseThrow(() -> new ClubApiException(HttpStatus.NOT_FOUND, "Club not found"));
    }

    private Club findApprovedClubEntity(UUID clubId) {
        return clubRepository.findByIdAndStatus(clubId, ClubStatus.APPROVED)
                .orElseThrow(() -> new ClubApiException(HttpStatus.NOT_FOUND, "Club not found"));
    }

    private UUID findCoordinatorUserId(UUID clubId) {
        return membershipRepository.findAllByClubIdAndStatusAndClubRoleOrderByRequestedAtAsc(
                        clubId, MembershipStatus.APPROVED, ClubRole.COORDINATOR)
                .stream()
                .map(ClubMembership::getUserId)
                .findFirst()
                .orElse(null);
    }

    private List<ClubResponse> toResponsesWithCoordinators(List<Club> clubs) {
        if (clubs.isEmpty()) {
            return List.of();
        }
        List<UUID> clubIds = clubs.stream().map(Club::getId).toList();
        Map<UUID, UUID> coordinators = membershipRepository
                .findAllByClubIdInAndClubRoleAndStatus(
                        clubIds, ClubRole.COORDINATOR, MembershipStatus.APPROVED)
                .stream()
                .collect(Collectors.toMap(ClubMembership::getClubId, ClubMembership::getUserId, (first, ignored) -> first));
        return clubs.stream()
                .map(club -> toResponse(club, coordinators.get(club.getId())))
                .toList();
    }

    private ClubResponse toResponse(Club club, UUID coordinatorUserId) {
        return new ClubResponse(
                club.getId(), club.getName(), club.getDescription(), club.getCategory(),
                club.getContactEmail(), club.getStatus(), club.getCreatedByUserId(),
                coordinatorUserId, club.getCreatedAt(), club.getUpdatedAt());
    }

    private ClubMembership newMembership(
            UUID clubId, UUID userId, ClubRole role, MembershipStatus status) {
        ClubMembership membership = new ClubMembership();
        membership.setClubId(clubId);
        membership.setUserId(userId);
        membership.setClubRole(role);
        membership.setStatus(status);
        membership.setRequestedAt(Instant.now());
        return membership;
    }

    private MembershipResponse toMembershipResponse(ClubMembership membership) {
        return new MembershipResponse(
                membership.getId(), membership.getClubId(), membership.getUserId(),
                membership.getClubRole(), membership.getStatus(),
                membership.getRequestedAt(), membership.getUpdatedAt());
    }

    private String normalizeOptional(String value) {
        return value == null || value.isBlank() ? null : value.trim().toLowerCase();
    }
}
