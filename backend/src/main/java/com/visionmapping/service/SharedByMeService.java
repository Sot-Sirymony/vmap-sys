package com.visionmapping.service;

import com.visionmapping.dto.response.SharedItemResponse;
import com.visionmapping.dto.response.SharedItemResponse.Kind;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.PlanShare;
import com.visionmapping.entity.ReportCoachShare;
import com.visionmapping.entity.ReportShareLink;
import com.visionmapping.entity.SavedReport;
import com.visionmapping.entity.SituationCoachShare;
import com.visionmapping.repository.PlanShareRepository;
import com.visionmapping.repository.ReportCoachShareRepository;
import com.visionmapping.repository.SituationCoachShareRepository;
import com.visionmapping.repository.ReportShareLinkRepository;
import com.visionmapping.service.support.EntityLookup;
import java.time.Clock;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V108 (FR-108-16 to FR-108-18): everything the signed-in person shares, in one
 * list. It only reads; each kind is stopped where it always was. Every query is
 * by the person's own id (NFR-108-03).
 */
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class SharedByMeService {

    private final EntityLookup lookup;
    private final PlanShareRepository plans;
    private final ReportShareLinkRepository reports;
    private final ReportCoachShareRepository coachShares;
    private final SituationCoachShareRepository situationShares;
    private final Clock clock;

    /** Newest first; the page puts the open ones on top. */
    public List<SharedItemResponse> list() {
        AppUser me = lookup.currentUser();
        Instant now = Instant.now(clock);
        AppUser coach = ReportCoachShareService.coachOf(me);
        return Stream.of(
                        plans.findByUser_IdOrderByCreatedAtDesc(me.getId()).stream().map(share -> ofPlan(share, now)),
                        reports.findByUser_Id(me.getId()).stream().map(link -> ofReport(link, now)),
                        // A share made with an earlier coach does not count: that coach can no longer see it.
                        coachShares.findByUser_Id(me.getId()).stream()
                                .filter(share -> coach != null && share.getCoach().getId().equals(coach.getId()))
                                .map(SharedByMeService::ofCoach),
                        coach == null ? Stream.<SharedItemResponse>empty()
                                : situationShares.findByUser_IdAndCoach_Id(me.getId(), coach.getId()).stream().map(SharedByMeService::ofSituation))
                .flatMap(items -> items)
                .sorted(Comparator.comparing(SharedItemResponse::createdAt).reversed()
                        .thenComparing(SharedItemResponse::kind).thenComparing(SharedItemResponse::id))
                .toList();
    }

    private static SharedItemResponse ofPlan(PlanShare share, Instant now) {
        boolean open = share.isOpenAt(now);
        return new SharedItemResponse(Kind.PLAN, share.getId(), share.getDream().getId(), share.getDream().getTitle(),
                share.getPartner() == null ? null : share.getPartner().getName(), share.getCreatedAt(), share.getExpiresAt(),
                share.getRevokedAt(), open, open && (share.getDream().isArchived() || share.getDream().isOutOfView()),
                share.getViewCount(), share.getLastViewedAt());
    }

    private static SharedItemResponse ofReport(ReportShareLink link, Instant now) {
        SavedReport report = link.getReport();
        boolean open = link.isOpenAt(now);
        return new SharedItemResponse(Kind.REPORT, link.getId(), report.getId(), report.getName(), null, link.getCreatedAt(),
                link.getExpiresAt(), link.getRevokedAt(), open, open && report.isArchived(), link.getViewCount(), link.getLastViewedAt());
    }

    /** V134 (FR-134-34). */
    private static SharedItemResponse ofSituation(SituationCoachShare share) {
        return new SharedItemResponse(Kind.SITUATION, share.getId(), share.getUser().getId(), "My situation", share.getCoach().getFullName(),
                share.getCreatedAt(), null, null, true, false, null, null);
    }

    private static SharedItemResponse ofCoach(ReportCoachShare share) {
        SavedReport report = share.getReport();
        return new SharedItemResponse(Kind.COACH, share.getId(), report.getId(), report.getName(), share.getCoach().getFullName(),
                share.getCreatedAt(), null, null, true, report.isArchived(), null, null);
    }
}
