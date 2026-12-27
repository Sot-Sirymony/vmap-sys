package com.visionmapping.service;

import com.visionmapping.dto.response.GrowthResponses.ChainFullCheckResponse;
import com.visionmapping.dto.response.GrowthResponses.ChainPlanResponse;
import com.visionmapping.dto.response.GrowthResponses.ProfileAssessmentResponse;
import com.visionmapping.dto.response.GrowthResponses.WhereIAmResponse;
import com.visionmapping.dto.response.GrowthResponses.WhereIAmResponse.NextLesson;
import com.visionmapping.dto.response.GrowthResponses.WhereIAmResponse.ReadyAgain;
import com.visionmapping.dto.response.GrowthResponses.WhereIAmResponse.WeekAction;
import com.visionmapping.entity.enums.ModuleStatus;
import com.visionmapping.repository.CriticismEntryRepository;
import com.visionmapping.repository.SetbackAttemptRepository;
import com.visionmapping.service.support.EntityLookup;
import java.util.Comparator;
import java.util.Objects;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** V107 (FR-107-28, NFR-107-04): the next lesson, this week's action, what is still open and a check to take again. */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class WhereIAmService {

    private final LearningModuleService modules;
    private final GrowthAssessmentService assessments;
    private final SetbackAttemptRepository setbacks;
    private final CriticismEntryRepository criticism;
    private final EntityLookup lookup;

    public WhereIAmResponse mine(String language) {
        Long userId = lookup.userId();
        NextLesson next = modules.listModules(language).stream().filter(module -> module.status() == ModuleStatus.AVAILABLE)
                .findFirst().map(module -> new NextLesson(module.number(), module.title())).orElse(null);
        WeekAction action = assessments.plans().stream().filter(ChainPlanResponse::focus)
                .filter(plan -> plan.weekAction() != null && !plan.weekAction().isBlank())
                .findFirst().map(plan -> new WeekAction(plan.weekAction(), plan.weekActionDone())).orElse(null);
        return new WhereIAmResponse(next, action, setbacks.countOpenWithoutNextTry(userId), criticism.countChangesNotMade(userId),
                readyAgain());
    }

    /** Only a check that was taken before can be taken again; its first take is offered on its own page. */
    @Nullable
    private ReadyAgain readyAgain() {
        ChainFullCheckResponse full = assessments.fullCheck();
        ProfileAssessmentResponse profile = assessments.profile();
        return Stream.of(
                        full.canTake() && full.nextRetakeOn() != null ? new ReadyAgain("FULL", full.nextRetakeOn()) : null,
                        profile.canTake() && profile.nextRetakeOn() != null ? new ReadyAgain("PROFILE", profile.nextRetakeOn()) : null)
                .filter(Objects::nonNull).min(Comparator.comparing(ReadyAgain::since)).orElse(null);
    }
}
