package com.visionmapping.service.ai;

import com.visionmapping.dto.request.PlanDraftContent;
import com.visionmapping.dto.request.PlanDraftContent.DraftGap;
import com.visionmapping.dto.request.PlanDraftContent.DraftGapHelper;
import com.visionmapping.dto.request.PlanDraftContent.DraftGoal;
import com.visionmapping.dto.request.PlanDraftContent.DraftHelper;
import com.visionmapping.dto.request.PlanDraftContent.DraftRisk;
import com.visionmapping.dto.request.PlanDraftContent.DraftStep;
import com.visionmapping.dto.request.PlanDraftContent.DraftTask;
import com.visionmapping.dto.request.ReviewRhythmRequest;
import com.visionmapping.dto.response.PlanAddResponses.AddPreview;
import com.visionmapping.dto.response.PlanAddResponses.Change;
import com.visionmapping.dto.response.PlanAddResponses.Creates;
import com.visionmapping.entity.Helper;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.HelperKind;
import com.visionmapping.service.HelperService;
import com.visionmapping.service.ReviewRhythmService;
import com.visionmapping.service.support.EntityLookup;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;

/**
 * V76 (FR-76-43, FR-76-44): what Add plan will create and change, worked out
 * on the server from the stored draft with the same choices the add makes
 * (PlanBuilderDraftService, PlanGapService). Writes nothing.
 */
@Service
@RequiredArgsConstructor
class PlanAddPreview {

    private final EntityLookup lookup;
    private final HelperService helperService;
    private final ReviewRhythmService rhythms;

    AddPreview of(Long dreamId, PlanDraftContent content) {
        Run run = new Run();
        for (DraftGoal goal : list(content.goals())) {
            if (goal.existingId() == null) {
                run.goals.add(name(goal.title()));
            }
            list(goal.steps()).forEach(step -> addStep(run, step));
        }
        for (DraftHelper helper : list(content.helpers())) {
            wholeDreamHelper(run, helper, list(content.risks()).stream().anyMatch(risk -> Objects.equals(risk.helperKey(), helper.key())));
        }
        for (DraftRisk risk : list(content.risks())) {
            run.obstacles.add(name(risk.title()));
            if (risk.linkKey() != null && risk.linkKey().startsWith(PlanBuilderDraftService.NEW_STEP_FOR_RISK)) {
                run.steps.add("Deal with: " + name(risk.title()));
            }
        }
        if (content.reviewRhythm() != null && replacesRhythm(dreamId, content.reviewRhythm())) {
            run.changes.add(new Change("REVIEWS", null, null));
        }
        return new AddPreview(new Creates(run.goals, run.steps, run.tasks, run.obstacles, List.copyOf(run.helpers.values()),
                List.copyOf(run.contacts.values()), List.copyOf(run.links.values())), run.changes);
    }

    private void addStep(Run run, DraftStep step) {
        List<DraftTask> tasks = list(step.tasks());
        if (step.existingId() == null) {
            run.steps.add(name(step.title()));
        } else if (step.makeComplex() && !tasks.isEmpty()) {
            VisionStep saved = lookup.step(step.existingId());
            if (!saved.isComplex()) {
                run.changes.add(new Change("STEP_COMPLEX", step.key(), saved.getTitle()));
            }
        }
        step.acceptedGaps().forEach(gap -> addGap(run, gap));
        for (DraftTask task : tasks) {
            run.tasks.add(name(task.title()));
            if (task.blockingGap() != null) {
                addGap(run, task.blockingGap());
            }
        }
    }

    private void addGap(Run run, DraftGap gap) {
        run.obstacles.add(name(gap.note()));
        for (DraftGapHelper helper : list(gap.helpers())) {
            if (helper.partnerId() == null && helper.helperId() != null) {
                Helper saved = helperService.helper(helper.helperId());
                if (saved.getPartner() == null) {
                    run.helpers.put("H" + saved.getId(), saved.getName());
                } else {
                    link(run, saved.getPartner());
                }
            } else if (helper.partnerId() != null || helper.kind() != null && helper.kind().canBePartner()) {
                person(run, helper.partnerId(), helper.name(), helper.role());
            } else {
                HelperKind kind = Objects.requireNonNullElse(helper.kind(), HelperKind.OTHER);
                String name = name(blank(helper.name()) ? helper.role() : helper.name());
                run.helpers.put(kind.name() + ":" + name.toLowerCase(Locale.ROOT), name);
            }
        }
    }

    /** A helper of an older draft: its own partner or a new contact, and on an obstacle only when a risk names it. */
    private void wholeDreamHelper(Run run, DraftHelper helper, boolean onObstacle) {
        Partner known = helper.partnerId() == null ? null : lookup.partner(helper.partnerId());
        String name = known != null ? known.getName() : name(blank(helper.name()) ? helper.role() : helper.name());
        String key = known != null ? "P" + known.getId() : "D" + helper.key();
        (known != null ? run.links : run.contacts).put(key, name);
        if (onObstacle) {
            run.helpers.put(key, name);
        }
    }

    /** A person or organisation: one already in Partners, or a new contact. */
    private void person(Run run, @Nullable Long partnerId, @Nullable String givenName, @Nullable String role) {
        String name = name(blank(givenName) ? role : givenName);
        Partner known = partnerId != null ? lookup.partner(partnerId) : helperService.partnerNamed(name);
        if (known != null) {
            link(run, known);
            return;
        }
        String key = "N" + name.toLowerCase(Locale.ROOT);
        run.contacts.put(key, name);
        run.helpers.put(key, name);
    }

    private static void link(Run run, Partner partner) {
        run.links.put("P" + partner.getId(), partner.getName());
        run.helpers.put("P" + partner.getId(), partner.getName());
    }

    private boolean replacesRhythm(Long dreamId, ReviewRhythmRequest chosen) {
        return rhythms.get(dreamId).map(saved -> saved.daily() != chosen.daily() || saved.quarterly() != chosen.quarterly()
                || !Objects.equals(saved.weeklyDay(), blank(chosen.weeklyDay()) ? null : chosen.weeklyDay())
                || !Objects.equals(saved.monthlyDay(), chosen.monthlyDay())).orElse(false);
    }

    private static <T> List<T> list(@Nullable List<T> items) {
        return Optional.ofNullable(items).orElse(List.of());
    }

    private static String name(@Nullable String title) {
        return title == null ? "" : title.trim();
    }

    private static boolean blank(@Nullable String value) {
        return value == null || value.isBlank();
    }

    /** What has been found so far; people and resources once each. */
    private static final class Run {
        private final List<String> goals = new ArrayList<>();
        private final List<String> steps = new ArrayList<>();
        private final List<String> tasks = new ArrayList<>();
        private final List<String> obstacles = new ArrayList<>();
        private final Map<String, String> helpers = new LinkedHashMap<>();
        private final Map<String, String> contacts = new LinkedHashMap<>();
        private final Map<String, String> links = new LinkedHashMap<>();
        private final List<Change> changes = new ArrayList<>();
    }
}
