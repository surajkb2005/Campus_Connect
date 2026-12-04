package com.campusconnect.club.service;

import com.campusconnect.club.dto.PositionDtos.ApplicationRequest;
import com.campusconnect.club.dto.PositionDtos.ApplicationReviewRequest;
import com.campusconnect.club.dto.PositionDtos.EligiblePositionResponse;
import com.campusconnect.club.dto.PositionDtos.MyPositionApplicationResponse;
import com.campusconnect.club.dto.PositionDtos.PositionApplicationResponse;
import com.campusconnect.club.dto.PositionDtos.PositionRequest;
import com.campusconnect.club.dto.PositionDtos.PositionResponse;
import com.campusconnect.club.dto.PositionDtos.PositionReviewRequest;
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
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PositionService {

    private final ClubRepository clubRepository;
    private final ClubMembershipRepository membershipRepository;
    private final ClubPositionRepository positionRepository;
    private final PositionApplicationRepository applicationRepository;

    public PositionService(
            ClubRepository clubRepository,
            ClubMembershipRepository membershipRepository,
            ClubPositionRepository positionRepository,
            PositionApplicationRepository applicationRepository) {
        this.clubRepository = clubRepository;
        this.membershipRepository = membershipRepository;
        this.positionRepository = positionRepository;
        this.applicationRepository = applicationRepository;
    }

    @Transactional(readOnly = true)
    public List<PositionResponse> listOpenPositions(UUID clubId, UUID requesterId, boolean admin) {
        requireApprovedClub(clubId);
        if (!admin) {
            requireApprovedMembership(clubId, requesterId);
        }
        return positionRepository.findAllByClubIdAndStatusOrderByCreatedAtDesc(clubId, PositionStatus.OPEN)
                .stream().map(this::toPositionResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<EligiblePositionResponse> listEligibleOpenPositions(UUID userId) {
        List<UUID> memberClubIds = membershipRepository
                .findAllByUserIdAndStatusOrderByRequestedAtDesc(userId, MembershipStatus.APPROVED)
                .stream()
                .map(ClubMembership::getClubId)
                .distinct()
                .toList();
        if (memberClubIds.isEmpty()) {
            return List.of();
        }
        Map<UUID, Club> approvedClubs = clubRepository.findAllById(memberClubIds).stream()
                .filter(club -> club.getStatus() == ClubStatus.APPROVED)
                .collect(Collectors.toMap(Club::getId, club -> club));
        if (approvedClubs.isEmpty()) {
            return List.of();
        }
        return positionRepository
                .findAllByClubIdInAndStatusOrderByCreatedAtDesc(approvedClubs.keySet(), PositionStatus.OPEN)
                .stream()
                .map(position -> {
                    Club club = approvedClubs.get(position.getClubId());
                    return new EligiblePositionResponse(
                            position.getId(),
                            position.getClubId(),
                            club != null ? club.getName() : "Campus club",
                            position.getTitle(),
                            position.getDescription(),
                            position.getStatus(),
                            position.getCreatedAt(),
                            position.getUpdatedAt());
                })
                .toList();
    }

    @Transactional
    public PositionResponse createPosition(UUID clubId, UUID coordinatorId, PositionRequest request) {
        requireCoordinator(clubId, coordinatorId);
        requireApprovedClub(clubId);
        ClubPosition position = new ClubPosition();
        position.setClubId(clubId);
        position.setTitle(request.title().trim());
        position.setDescription(request.description().trim());
        position.setStatus(PositionStatus.OPEN);
        position.setCreatedByUserId(coordinatorId);
        return toPositionResponse(positionRepository.saveAndFlush(position));
    }

    @Transactional
    public PositionResponse reviewPosition(
            UUID clubId, UUID positionId, UUID coordinatorId, PositionReviewRequest request) {
        requireCoordinator(clubId, coordinatorId);
        ClubPosition position = positionRepository.findByIdAndClubId(positionId, clubId)
                .orElseThrow(() -> new ClubApiException(HttpStatus.NOT_FOUND, "Position not found"));
        position.setStatus(request.status());
        return toPositionResponse(positionRepository.saveAndFlush(position));
    }

    @Transactional
    public PositionApplicationResponse apply(
            UUID clubId, UUID positionId, UUID userId, ApplicationRequest request) {
        requireApprovedClub(clubId);
        requireApprovedMembership(clubId, userId);
        findOpenPosition(clubId, positionId);
        PositionApplication application = applicationRepository.findByPositionIdAndUserId(positionId, userId)
                .map(existing -> {
                    if (existing.getStatus() != PositionApplicationStatus.REJECTED) {
                        throw new ClubApiException(
                                HttpStatus.CONFLICT, "An application already exists for this position.");
                    }
                    existing.setStatement(request.statement().trim());
                    existing.setStatus(PositionApplicationStatus.PENDING);
                    return existing;
                })
                .orElseGet(() -> newApplication(clubId, positionId, userId, request.statement().trim()));
        return toApplicationResponse(applicationRepository.saveAndFlush(application));
    }

    @Transactional(readOnly = true)
    public List<PositionApplicationResponse> listApplications(
            UUID clubId, UUID positionId, UUID requesterId, boolean admin) {
        if (!admin) requireCoordinator(clubId, requesterId);
        positionRepository.findByIdAndClubId(positionId, clubId)
                .orElseThrow(() -> new ClubApiException(HttpStatus.NOT_FOUND, "Position not found"));
        return applicationRepository.findAllByPositionIdOrderByAppliedAtAsc(positionId)
                .stream().map(this::toApplicationResponse).toList();
    }

    @Transactional
    public PositionApplicationResponse reviewApplication(
            UUID clubId, UUID positionId, UUID applicationId, UUID coordinatorId,
            ApplicationReviewRequest request) {
        requireCoordinator(clubId, coordinatorId);
        if (request.status() == PositionApplicationStatus.PENDING) {
            throw new ClubApiException(HttpStatus.BAD_REQUEST, "An application can only be approved or rejected.");
        }
        PositionApplication application = applicationRepository.findByIdAndPositionId(applicationId, positionId)
                .filter(item -> item.getClubId().equals(clubId))
                .orElseThrow(() -> new ClubApiException(HttpStatus.NOT_FOUND, "Application not found"));
        if (application.getStatus() != PositionApplicationStatus.PENDING) {
            throw new ClubApiException(HttpStatus.CONFLICT, "Only pending applications can be reviewed.");
        }
        application.setStatus(request.status());
        return toApplicationResponse(applicationRepository.saveAndFlush(application));
    }

    @Transactional(readOnly = true)
    public List<MyPositionApplicationResponse> listMyApplications(UUID userId) {
        Set<UUID> approvedClubIds = membershipRepository
                .findAllByUserIdAndStatusOrderByRequestedAtDesc(userId, MembershipStatus.APPROVED)
                .stream()
                .map(ClubMembership::getClubId)
                .collect(Collectors.toSet());
        if (approvedClubIds.isEmpty()) {
            return List.of();
        }
        List<PositionApplication> applications = applicationRepository.findAllByUserIdOrderByAppliedAtDesc(userId)
                .stream()
                .filter(application -> approvedClubIds.contains(application.getClubId()))
                .toList();
        if (applications.isEmpty()) return List.of();

        Map<UUID, ClubPosition> positions = positionRepository.findAllById(
                        applications.stream().map(PositionApplication::getPositionId).distinct().toList())
                .stream().collect(Collectors.toMap(ClubPosition::getId, position -> position));
        Map<UUID, Club> clubs = clubRepository.findAllById(
                        applications.stream().map(PositionApplication::getClubId).distinct().toList())
                .stream().collect(Collectors.toMap(Club::getId, club -> club));

        return applications.stream().map(application -> {
            ClubPosition position = positions.get(application.getPositionId());
            Club club = clubs.get(application.getClubId());
            if (position == null || club == null) {
                throw new ClubApiException(HttpStatus.INTERNAL_SERVER_ERROR, "An application references missing club data.");
            }
            return new MyPositionApplicationResponse(
                    application.getId(), position.getId(), club.getId(), club.getName(), position.getTitle(),
                    application.getStatement(), application.getStatus(), application.getAppliedAt(),
                    application.getUpdatedAt());
        }).toList();
    }

    private ClubPosition findOpenPosition(UUID clubId, UUID positionId) {
        return positionRepository.findByIdAndClubId(positionId, clubId)
                .filter(position -> position.getStatus() == PositionStatus.OPEN)
                .orElseThrow(() -> new ClubApiException(HttpStatus.NOT_FOUND, "Open position not found"));
    }

    private void requireApprovedClub(UUID clubId) {
        if (clubRepository.findByIdAndStatus(clubId, ClubStatus.APPROVED).isEmpty()) {
            throw new ClubApiException(HttpStatus.NOT_FOUND, "Club not found");
        }
    }

    private void requireApprovedMembership(UUID clubId, UUID userId) {
        if (!membershipRepository.existsByClubIdAndUserIdAndStatus(
                clubId, userId, MembershipStatus.APPROVED)) {
            throw new ClubApiException(
                    HttpStatus.FORBIDDEN,
                    "Only approved club members can view or apply for positions in this club.");
        }
    }

    private void requireCoordinator(UUID clubId, UUID userId) {
        if (!membershipRepository.existsByClubIdAndUserIdAndClubRoleAndStatus(
                clubId, userId, ClubRole.COORDINATOR, MembershipStatus.APPROVED)) {
            throw new ClubApiException(HttpStatus.FORBIDDEN, "You are not the coordinator of this club.");
        }
    }

    private PositionApplication newApplication(UUID clubId, UUID positionId, UUID userId, String statement) {
        PositionApplication application = new PositionApplication();
        application.setClubId(clubId);
        application.setPositionId(positionId);
        application.setUserId(userId);
        application.setStatement(statement);
        application.setStatus(PositionApplicationStatus.PENDING);
        return application;
    }

    private PositionResponse toPositionResponse(ClubPosition position) {
        return new PositionResponse(
                position.getId(), position.getClubId(), position.getTitle(), position.getDescription(),
                position.getStatus(), position.getCreatedAt(), position.getUpdatedAt());
    }

    private PositionApplicationResponse toApplicationResponse(PositionApplication application) {
        return new PositionApplicationResponse(
                application.getId(), application.getPositionId(), application.getClubId(), application.getUserId(),
                application.getStatement(), application.getStatus(), application.getAppliedAt(),
                application.getUpdatedAt());
    }
}
