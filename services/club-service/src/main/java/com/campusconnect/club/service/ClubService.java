package com.campusconnect.club.service;

import com.campusconnect.club.dto.ClubDtos.ClubApprovalRequest;
import com.campusconnect.club.dto.ClubDtos.ClubRequest;
import com.campusconnect.club.dto.ClubDtos.ClubResponse;
import com.campusconnect.club.dto.ClubDtos.MembershipResponse;
import com.campusconnect.club.dto.ClubDtos.MembershipReviewRequest;
import com.campusconnect.club.dto.ClubDtos.MyMembershipResponse;
import com.campusconnect.club.dto.ClubDtos.UserSummary;
import com.campusconnect.club.entity.Club;
import com.campusconnect.club.entity.ClubMembership;
import com.campusconnect.club.entity.ClubRole;
import com.campusconnect.club.entity.ClubStatus;
import com.campusconnect.club.entity.MembershipStatus;
import com.campusconnect.club.exception.ClubApiException;
import com.campusconnect.club.repository.ClubMembershipRepository;
import com.campusconnect.club.repository.ClubRepository;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Service
public class ClubService {

    private static final Logger log = LoggerFactory.getLogger(ClubService.class);
    private static final String INTERNAL_SECRET_HEADER = "X-Internal-Secret";

    private final ClubRepository clubRepository;
    private final ClubMembershipRepository membershipRepository;
    private final RestClient restClient;
    private final String userServiceUrl;
    private final String internalSecret;

    public ClubService(ClubRepository clubRepository, ClubMembershipRepository membershipRepository) {
        this.clubRepository = clubRepository;
        this.membershipRepository = membershipRepository;
        this.restClient = null;
        this.userServiceUrl = "";
        this.internalSecret = "";
    }

    @Autowired
    public ClubService(
            ClubRepository clubRepository,
            ClubMembershipRepository membershipRepository,
            RestClient.Builder restClientBuilder,
            @Value("${app.user-service-url:http://localhost:8081}") String userServiceUrl,
            @Value("${app.internal-secret:dev-only-campusconnect-internal-secret}") String internalSecret) {
        this.clubRepository = clubRepository;
        this.membershipRepository = membershipRepository;
        this.restClient = restClientBuilder.build();
        this.userServiceUrl = userServiceUrl;
        this.internalSecret = internalSecret;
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
        return toResponse(savedClub, null, null);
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
    public List<ClubResponse> listAllClubsForAdmin(ClubStatus status) {
        List<Club> clubs = status != null
                ? clubRepository.findAllByStatusOrderByCreatedAtDesc(status)
                : clubRepository.findAllByOrderByCreatedAtDesc();
        return toResponsesWithCoordinators(clubs);
    }

    @Transactional(readOnly = true)
    public ClubResponse getApprovedClub(UUID clubId) {
        Club club = clubRepository.findByIdAndStatus(clubId, ClubStatus.APPROVED)
                .orElseThrow(() -> new ClubApiException(HttpStatus.NOT_FOUND, "Club not found"));
        UUID coordinatorUserId = findCoordinatorUserId(clubId);
        return toResponse(club, coordinatorUserId, fetchUserQuietly(coordinatorUserId));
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
        UUID assignedCoord = request.status() == ClubStatus.APPROVED ? coordinatorUserId : null;
        return toResponse(savedClub, assignedCoord, fetchUserQuietly(assignedCoord));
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
        return toMembershipResponse(membershipRepository.saveAndFlush(membership), fetchUserQuietly(userId));
    }

    @Transactional(readOnly = true)
    public List<MembershipResponse> listMembershipRequests(UUID clubId, UUID coordinatorUserId) {
        requireCoordinator(clubId, coordinatorUserId);
        return toMembershipResponses(
                membershipRepository.findAllByClubIdAndStatusAndClubRoleOrderByRequestedAtAsc(
                        clubId, MembershipStatus.PENDING, ClubRole.MEMBER));
    }

    @Transactional(readOnly = true)
    public List<MyMembershipResponse> listMyMemberships(UUID userId) {
        List<ClubMembership> memberships = membershipRepository.findAllByUserIdOrderByRequestedAtDesc(userId);
        if (memberships.isEmpty()) {
            return List.of();
        }

        List<UUID> clubIds = memberships.stream().map(ClubMembership::getClubId).distinct().toList();
        Map<UUID, Club> clubs = new HashMap<>();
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
        ClubMembership saved = membershipRepository.saveAndFlush(membership);
        return toMembershipResponse(saved, fetchUserQuietly(saved.getUserId()));
    }

    @Transactional(readOnly = true)
    public List<MembershipResponse> listMembers(UUID clubId, UUID requesterUserId, boolean admin) {
        findApprovedClubEntity(clubId);
        if (!admin) {
            requireCoordinator(clubId, requesterUserId);
        }
        return toMembershipResponses(
                membershipRepository.findAllByClubIdAndStatusOrderByRequestedAtAsc(
                        clubId, MembershipStatus.APPROVED));
    }

    @Transactional
    public ClubResponse updateClub(UUID clubId, UUID coordinatorUserId, ClubRequest request) {
        requireCoordinator(clubId, coordinatorUserId);
        Club club = findApprovedClubEntity(clubId);
        club.setName(request.name().trim());
        club.setDescription(request.description().trim());
        club.setCategory(request.category().trim());
        club.setContactEmail(normalizeOptional(request.contactEmail()));
        return toResponse(clubRepository.saveAndFlush(club), coordinatorUserId, fetchUserQuietly(coordinatorUserId));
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
        Map<UUID, UserSummary> userCache = new HashMap<>();
        return clubs.stream()
                .map(club -> {
                    UUID coordinatorId = coordinators.get(club.getId());
                    UserSummary coordinator = coordinatorId == null
                            ? null
                            : userCache.computeIfAbsent(coordinatorId, this::fetchUserQuietly);
                    return toResponse(club, coordinatorId, coordinator);
                })
                .toList();
    }

    private ClubResponse toResponse(Club club, UUID coordinatorUserId, UserSummary coordinator) {
        return new ClubResponse(
                club.getId(),
                club.getName(),
                club.getDescription(),
                club.getCategory(),
                club.getContactEmail(),
                club.getStatus(),
                club.getCreatedByUserId(),
                coordinatorUserId,
                coordinator != null ? coordinator.name() : null,
                coordinator != null ? coordinator.email() : null,
                club.getCreatedAt(),
                club.getUpdatedAt());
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

    private List<MembershipResponse> toMembershipResponses(List<ClubMembership> memberships) {
        Map<UUID, UserSummary> userCache = new HashMap<>();
        return memberships.stream()
                .map(membership -> toMembershipResponse(
                        membership, userCache.computeIfAbsent(membership.getUserId(), this::fetchUserQuietly)))
                .toList();
    }

    private MembershipResponse toMembershipResponse(ClubMembership membership, UserSummary user) {
        return new MembershipResponse(
                membership.getId(),
                membership.getClubId(),
                membership.getUserId(),
                user != null ? user.name() : null,
                user != null ? user.email() : null,
                user != null ? user.department() : null,
                user != null ? user.semester() : null,
                membership.getClubRole(),
                membership.getStatus(),
                membership.getRequestedAt(),
                membership.getUpdatedAt());
    }

    private UserSummary fetchUserQuietly(UUID userId) {
        if (restClient == null || userId == null || userServiceUrl.isBlank()) {
            return null;
        }
        try {
            return restClient.get()
                    .uri(userServiceUrl + "/internal/users/" + userId)
                    .header(INTERNAL_SECRET_HEADER, internalSecret)
                    .retrieve()
                    .body(UserSummary.class);
        } catch (RestClientException exception) {
            log.warn("Unable to fetch user {} details from user-service", userId, exception);
            return null;
        }
    }

    private String normalizeOptional(String value) {
        return value == null || value.isBlank() ? null : value.trim().toLowerCase();
    }
}
