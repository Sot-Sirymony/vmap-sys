package com.visionmapping.service.money;

import com.visionmapping.dto.request.HideWarningRequest;
import com.visionmapping.dto.response.CurrentSituationResponse;
import com.visionmapping.dto.response.EarlyWarningResponse;
import com.visionmapping.dto.response.EarlyWarningResponse.Item;
import com.visionmapping.dto.response.PlanScheduleResponses.LoadWeek;
import com.visionmapping.entity.HiddenEarlyWarning;
import com.visionmapping.entity.Obstacle;
import com.visionmapping.entity.SelfAssessmentItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.Currency;
import com.visionmapping.entity.enums.EarlyWarningKind;
import com.visionmapping.entity.enums.SelfAssessmentSource;
import com.visionmapping.repository.HiddenEarlyWarningRepository;
import com.visionmapping.repository.ObstacleRepository;
import com.visionmapping.repository.SelfAssessmentItemRepository;
import com.visionmapping.service.CurrentSituationService;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.ai.PlanScheduleService;
import com.visionmapping.util.Copies;
import com.visionmapping.util.Sha256;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V134 (FR-134-29 to FR-134-31, 6.5): what may go wrong with a dream's plan, each with its reason. Rules only: no AI, no
 * score and no chance of success (BR-134-7), and nothing is sent to anybody.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class EarlyWarningService {

    private final EntityLookup lookup;
    private final DreamMoneyService money;
    private final PlanScheduleService schedule;
    private final SelfAssessmentItemRepository assessments;
    private final ObstacleRepository obstacles;
    private final CurrentSituationService situations;
    private final HiddenEarlyWarningRepository hiddenWarnings;

    @Transactional(readOnly = true)
    public List<EarlyWarningResponse> ofDream(Long dreamId) {
        if (lookup.dream(dreamId).isArchived()) {
            return List.of();
        }
        Long userId = lookup.userId();
        Map<EarlyWarningKind, String> hidden = hiddenWarnings.findByUserIdAndDreamId(userId, dreamId).stream()
                .collect(Collectors.toMap(HiddenEarlyWarning::getKind, HiddenEarlyWarning::getFigures));
        DreamMoneyService.Ledger ledger = money.ledger(dreamId);
        List<SelfAssessmentItem> waiting = assessments.findByUser_IdAndDream_IdAndArchivedFalse(userId, dreamId).stream()
                .filter(item -> item.isTopGap() && !item.needs().isEmpty()).sorted(Comparator.comparing(SelfAssessmentItem::getId)).toList();
        List<Found> found = new ArrayList<>();
        moneyShort(ledger).ifPresent(found::add);
        hours(dreamId).ifPresent(found::add);
        costsMissing(ledger).ifPresent(found::add);
        topGaps(waiting).ifPresent(found::add);
        noHelper(userId, dreamId).ifPresent(found::add);
        situationOld(userId, waiting).ifPresent(found::add);
        return found.stream().map(warning -> warning.toResponse(hidden)).toList();
    }

    /** FR-134-31. */
    public void hide(Long dreamId, HideWarningRequest request) {
        lookup.dream(dreamId);
        Long userId = lookup.userId();
        Optional<HiddenEarlyWarning> before = hiddenWarnings.findByUserIdAndDreamIdAndKind(userId, dreamId, request.kind());
        if (!request.hidden()) {
            before.ifPresent(hiddenWarnings::delete);
            return;
        }
        HiddenEarlyWarning warning = before.orElseGet(HiddenEarlyWarning::new);
        warning.setUserId(userId);
        warning.setDreamId(dreamId);
        warning.setKind(request.kind());
        warning.setFigures(request.figures());
        hiddenWarnings.save(warning);
    }

    /** facts: everything the warning says; it is hidden while these stay the same. */
    private record Found(EarlyWarningKind kind, String facts, @Nullable LocalDate on, @Nullable BigDecimal amount,
                         @Nullable Currency currency, int count, List<Item> items) {
        Found {
            items = Copies.list(items);
        }

        EarlyWarningResponse toResponse(Map<EarlyWarningKind, String> hidden) {
            String figures = Sha256.hex(facts);
            return new EarlyWarningResponse(kind, figures, figures.equals(hidden.get(kind)), on, amount, currency, count, items);
        }
    }

    private static Optional<Found> moneyShort(DreamMoneyService.Ledger ledger) {
        return ledger.check().flatMap(check -> check.firstShortage().map(shortage -> {
            Map<Long, VisionStep> byId = ledger.steps().stream().collect(Collectors.toMap(VisionStep::getId, Function.identity()));
            // The steps that need money by then, the dearest first: moving or changing one of these can solve it.
            List<Item> items = check.needs().stream().filter(need -> !need.month().isAfter(shortage.month()) && need.amount().signum() > 0)
                    .sorted(Comparator.comparing(MoneyCheck.Need::amount).reversed().thenComparing(MoneyCheck.Need::stepId))
                    .map(need -> {
                        VisionStep step = byId.get(need.stepId());
                        return new Item(need.stepId(), step.getTitle(), need.amount(), DreamMoneyService.dateOf(step).orElse(null),
                                check.fitsFrom(need).map(month -> month.atDay(1)).orElse(null));
                    }).toList();
            YearMonth month = shortage.month();
            return new Found(EarlyWarningKind.MONEY_SHORT, month + "|" + shortage.missing().toPlainString() + ledger.currency(), month.atDay(1),
                    shortage.missing(), ledger.currency(), items.size(), items);
        }));
    }

    /** The plan's own hours check; there is no second calculation. */
    private Optional<Found> hours(Long dreamId) {
        List<LoadWeek> full = schedule.loadOfSavedPlan(dreamId).overHours();
        return full.isEmpty() ? Optional.empty() : Optional.of(new Found(EarlyWarningKind.HOURS,
                full.stream().map(week -> week.weekStart() + "=" + week.saved().add(week.draft())).collect(Collectors.joining(",")),
                full.get(0).weekStart(), null, null, full.size(), List.of()));
    }

    private static Optional<Found> costsMissing(DreamMoneyService.Ledger ledger) {
        return ledger.check().flatMap(check -> list(EarlyWarningKind.COSTS_MISSING, ledger.steps().stream().filter(ledger::hasNoCost)
                .sorted(Comparator.comparing(VisionStep::getId))
                .map(step -> new Item(step.getId(), step.getTitle(), null, DreamMoneyService.dateOf(step).orElse(null), null)).toList(), ""));
    }

    private static Optional<Found> topGaps(List<SelfAssessmentItem> waiting) {
        return list(EarlyWarningKind.TOP_GAP, waiting.stream()
                .map(gap -> new Item(gap.getId(), gap.getDescription(), null, null, null)).toList(),
                waiting.stream().map(gap -> gap.needs().toString()).collect(Collectors.joining()));
    }

    private Optional<Found> noHelper(Long userId, Long dreamId) {
        return list(EarlyWarningKind.NO_HELPER, obstacles.findOpenOfDreamWithoutHelper(userId, dreamId).stream()
                .map(EarlyWarningService::obstacle).toList(), "");
    }

    private static Item obstacle(Obstacle obstacle) {
        return new Item(obstacle.getId(), obstacle.getTitle(), null, null, null);
    }

    /** Only when another warning stands on it: a gap that came from comparing with the situation. */
    private Optional<Found> situationOld(Long userId, List<SelfAssessmentItem> waiting) {
        if (waiting.stream().noneMatch(gap -> gap.getSource() == SelfAssessmentSource.CURRENT_SITUATION)) {
            return Optional.empty();
        }
        CurrentSituationResponse situation = situations.forUser(userId);
        return Optional.ofNullable(situation.checkedAt()).filter(checked -> situation.checkDue())
                .map(checked -> new Found(EarlyWarningKind.SITUATION_OLD, checked.toString(), LocalDate.ofInstant(checked, ZoneOffset.UTC),
                        null, null, 1, List.of()));
    }

    private static Optional<Found> list(EarlyWarningKind kind, List<Item> items, String more) {
        return items.isEmpty() ? Optional.empty() : Optional.of(new Found(kind,
                items.stream().map(item -> String.valueOf(item.id())).collect(Collectors.joining(",")) + more, null, null, null, items.size(), items));
    }
}
