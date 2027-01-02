package com.visionmapping.service.money;

import com.visionmapping.dto.request.DreamMoneyRequest;
import com.visionmapping.dto.request.StepPaymentRequest;
import com.visionmapping.dto.response.DreamMoneyResponse;
import com.visionmapping.dto.response.DreamMoneyResponse.GoalCost;
import com.visionmapping.dto.response.StepCostResponse;
import com.visionmapping.entity.DreamMoney;
import com.visionmapping.entity.StepCost;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.Currency;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.DreamMoneyRepository;
import com.visionmapping.repository.StepCostRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.util.Copies;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V134 (FR-134-25 to FR-134-28): what steps cost, and the money set aside for a dream. Every read and write is about the
 * caller's own rows (BR-134-1). No amount is ever logged (NFR-134-04).
 */
@Service
@Transactional
@RequiredArgsConstructor
public class DreamMoneyService {

    private static final BigDecimal ZERO = BigDecimal.ZERO;

    private final EntityLookup lookup;
    private final StepCostRepository costs;
    private final DreamMoneyRepository monies;
    private final VisionStepRepository steps;
    private final Clock clock;
    private final Clock personClock;

    /** A dream's active steps with what they cost. A cost in another currency than the dream's is not known here. */
    record Ledger(Currency currency, @Nullable DreamMoney money, List<VisionStep> steps, Map<Long, StepCost> costs, LocalDate today) {
        Ledger {
            steps = Copies.list(steps);
            costs = Copies.map(costs);
        }

        Optional<StepCost> cost(VisionStep step) {
            return Optional.ofNullable(costs.get(step.getId())).filter(cost -> cost.getCurrency() == currency);
        }

        /** What still has to be paid for this step; empty when it is paid or not known. */
        Optional<BigDecimal> unpaid(VisionStep step) {
            return cost(step).filter(cost -> !cost.isPaid()).map(StepCost::getEstimatedCost);
        }

        boolean hasNoCost(VisionStep step) {
            return step.getStatus() != WorkStatus.COMPLETED
                    && cost(step).filter(cost -> cost.isPaid() || cost.getEstimatedCost() != null).isEmpty();
        }

        /** 6.6; empty when no money is given. */
        Optional<MoneyCheck> check() {
            if (money == null || money.getMoneyLeft() == null) {
                return Optional.empty();
            }
            YearMonth now = YearMonth.from(today);
            List<MoneyCheck.Need> needs = steps.stream().filter(step -> dateOf(step).isPresent() && unpaid(step).isPresent())
                    .map(step -> new MoneyCheck.Need(step.getId(), MoneyCheck.monthOf(dateOf(step).orElseThrow(), now), unpaid(step).orElseThrow()))
                    .toList();
            BigDecimal paid = steps.stream().flatMap(step -> cost(step).stream()).filter(this::paidSinceGiven).map(StepCost::getPaidCost)
                    .reduce(ZERO, BigDecimal::add);
            return Optional.of(new MoneyCheck(money.getMoneyLeft(), Optional.ofNullable(money.getMoneyMonthly()).orElse(ZERO),
                    money.getGivenOn(), paid, needs, now));
        }

        /** Rule 1. A payment of the same day that was already there is in the amount left, so it is not taken off twice. */
        private boolean paidSinceGiven(StepCost cost) {
            if (!cost.isPaid() || money == null || cost.getPaidOn().isBefore(money.getGivenOn())) {
                return false;
            }
            return cost.getPaidOn().isAfter(money.getGivenOn()) || cost.getPaidRecordedAt().isAfter(money.getGivenAt());
        }
    }

    /** Rule 3. */
    static Optional<LocalDate> dateOf(VisionStep step) {
        return Stream.of(Optional.ofNullable(step.getStartDate()), Optional.ofNullable(step.getTargetDate())).flatMap(Optional::stream).findFirst();
    }

    @Transactional(readOnly = true)
    public DreamMoneyResponse ofDream(Long dreamId) {
        return toResponse(ledger(dreamId));
    }

    @Transactional(readOnly = true)
    Ledger ledger(Long dreamId) {
        lookup.dream(dreamId);
        Long userId = lookup.userId();
        DreamMoney money = monies.findById(dreamId).orElse(null);
        // Rule 5: archived steps and goals do not count.
        List<VisionStep> active = steps.findActiveForDream(userId, dreamId);
        Map<Long, StepCost> known = costs.findOfDream(userId, dreamId).stream().collect(Collectors.toMap(StepCost::getStepId, Function.identity()));
        return new Ledger(money == null ? Currency.USD : money.getCurrency(), money, active, known, LocalDate.now(personClock));
    }

    /** FR-134-27. The amount is what is left today, so the count starts again each time. */
    public DreamMoneyResponse saveMoney(Long dreamId, DreamMoneyRequest request) {
        lookup.dream(dreamId);
        if (request.moneyLeft() == null && request.moneyMonthly() != null) {
            throw new BusinessRuleException("Say how much is left today first. It can be 0.");
        }
        DreamMoney money = moneyOf(dreamId, request.currency());
        if (money.getCurrency() != request.currency()) {
            // Amounts are not converted: the numbers stay, in the new currency.
            for (StepCost cost : costs.findOfDream(lookup.userId(), dreamId)) {
                cost.setEstimatedCost(amount(cost.getEstimatedCost(), request.currency()));
                cost.setPaidCost(amount(cost.getPaidCost(), request.currency()));
                cost.setCurrency(request.currency());
            }
            money.setCurrency(request.currency());
        }
        money.setMoneyLeft(amount(request.moneyLeft(), request.currency()));
        money.setMoneyMonthly(amount(request.moneyMonthly(), request.currency()));
        money.setGivenOn(request.moneyLeft() == null ? null : LocalDate.now(personClock));
        money.setGivenAt(request.moneyLeft() == null ? null : Instant.now(clock));
        monies.saveAndFlush(money);
        return ofDream(dreamId);
    }

    @Transactional(readOnly = true)
    public StepCostResponse ofStep(Long stepId) {
        VisionStep step = lookup.step(stepId);
        return costs.findById(stepId).map(DreamMoneyService::toResponse)
                .orElseGet(() -> new StepCostResponse(stepId, currencyOf(step.getGoal().getDream().getId()), null, null, null));
    }

    /** FR-134-25. */
    public StepCostResponse saveEstimate(Long stepId, @Nullable BigDecimal estimate) {
        StepCost cost = costOf(lookup.step(stepId));
        cost.setEstimatedCost(amount(estimate, cost.getCurrency()));
        if (estimate == null && !cost.isPaid()) {
            costs.delete(cost);
        } else {
            costs.save(cost);
        }
        return toResponse(cost);
    }

    /** FR-134-26. It does not complete the step. */
    public StepCostResponse pay(Long stepId, StepPaymentRequest request) {
        if (request.paidOn().isAfter(LocalDate.now(personClock))) {
            throw new BusinessRuleException("The day it was paid cannot be in the future.");
        }
        StepCost cost = costOf(lookup.step(stepId));
        cost.setPaidCost(amount(request.paidCost(), cost.getCurrency()));
        cost.setPaidOn(request.paidOn());
        cost.setPaidRecordedAt(Instant.now(clock));
        return toResponse(costs.save(cost));
    }

    /** FR-134-26: Undo; the estimate stays. */
    public StepCostResponse undoPayment(Long stepId) {
        lookup.step(stepId);
        costs.findById(stepId).ifPresent(cost -> {
            cost.setPaidCost(null);
            cost.setPaidOn(null);
            cost.setPaidRecordedAt(null);
            if (cost.getEstimatedCost() == null) {
                costs.delete(cost);
            }
        });
        costs.flush();
        return ofStep(stepId);
    }

    /** FR-134-32: the costs of an imported step. A dream without a currency takes the workbook's. */
    public void imported(Long stepId, StepCostResponse row) {
        Long dreamId = lookup.step(stepId).getGoal().getDream().getId();
        if (!monies.existsById(dreamId)) {
            monies.save(moneyOf(dreamId, row.currency()));
        }
        StepCost cost = newCost(stepId, row.currency());
        cost.setEstimatedCost(amount(row.estimatedCost(), row.currency()));
        cost.setPaidCost(amount(row.paidCost(), row.currency()));
        if (row.paidCost() != null) {
            cost.setPaidOn(Optional.ofNullable(row.paidOn()).orElseGet(() -> LocalDate.now(personClock)));
            cost.setPaidRecordedAt(Instant.now(clock));
        }
        costs.save(cost);
    }

    /** The owner's Excel export and data export. */
    @Transactional(readOnly = true)
    public List<StepCostResponse> stepsForExport(Long userId) {
        return costs.findByUserIdOrderByStepId(userId).stream().map(DreamMoneyService::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<DreamMoney> moneyForExport(Long userId) {
        return monies.findByUserIdOrderByDreamId(userId);
    }

    private DreamMoney moneyOf(Long dreamId, Currency currency) {
        return monies.findById(dreamId).orElseGet(() -> {
            DreamMoney money = new DreamMoney();
            money.setDreamId(dreamId);
            money.setUserId(lookup.userId());
            // Costs typed before any money was given are in the currency the page showed.
            money.setCurrency(costs.findOfDream(lookup.userId(), dreamId).isEmpty() ? currency : Currency.USD);
            return money;
        });
    }

    private Currency currencyOf(Long dreamId) {
        return monies.findById(dreamId).map(DreamMoney::getCurrency).orElse(Currency.USD);
    }

    private StepCost costOf(VisionStep step) {
        Currency currency = currencyOf(step.getGoal().getDream().getId());
        StepCost cost = costs.findById(step.getId()).orElseGet(() -> newCost(step.getId(), currency));
        if (cost.getCurrency() != currency && cost.isPaid()) {
            throw new BusinessRuleException("This step was paid in another currency. Undo that payment first.");
        }
        if (cost.getCurrency() != currency) {
            cost.setEstimatedCost(null);
            cost.setCurrency(currency);
        }
        return cost;
    }

    private StepCost newCost(Long stepId, Currency currency) {
        StepCost cost = new StepCost();
        cost.setStepId(stepId);
        cost.setUserId(lookup.userId());
        cost.setCurrency(currency);
        return cost;
    }

    /** NFR-134-09: two places for USD, none for KHR. */
    @Nullable
    static BigDecimal amount(@Nullable BigDecimal value, Currency currency) {
        if (value == null) {
            return null;
        }
        if (currency == Currency.KHR && value.stripTrailingZeros().scale() > 0) {
            throw new BusinessRuleException("Riel amounts have no cents. Use whole numbers.");
        }
        return value.setScale(2, RoundingMode.UNNECESSARY);
    }

    private static DreamMoneyResponse toResponse(Ledger ledger) {
        Map<Long, List<VisionStep>> byGoal = ledger.steps().stream()
                .collect(Collectors.groupingBy(step -> step.getGoal().getId(), LinkedHashMap::new, Collectors.toList()));
        List<GoalCost> goals = byGoal.entrySet().stream()
                .map(goal -> new GoalCost(goal.getKey(), total(ledger, goal.getValue()), withoutCost(ledger, goal.getValue()))).toList();
        BigDecimal paid = ledger.steps().stream().flatMap(step -> ledger.cost(step).stream()).filter(StepCost::isPaid)
                .map(StepCost::getPaidCost).reduce(ZERO, BigDecimal::add);
        BigDecimal withoutDate = ledger.steps().stream().filter(step -> dateOf(step).isEmpty()).flatMap(step -> ledger.unpaid(step).stream())
                .reduce(ZERO, BigDecimal::add);
        DreamMoney money = ledger.money();
        return new DreamMoneyResponse(ledger.currency(), money == null ? null : money.getMoneyLeft(),
                money == null ? null : money.getMoneyMonthly(), money == null ? null : money.getGivenOn(),
                ledger.check().map(MoneyCheck::leftNow).orElse(null), total(ledger, ledger.steps()), paid, withoutDate,
                withoutCost(ledger, ledger.steps()), goals,
                ledger.steps().stream().map(step -> ledger.costs().get(step.getId())).filter(cost -> cost != null)
                        .map(DreamMoneyService::toResponse).toList());
    }

    /** FR-134-28: what was paid where it is known, else the estimate. */
    private static BigDecimal total(Ledger ledger, List<VisionStep> steps) {
        return steps.stream().flatMap(step -> ledger.cost(step).stream())
                .map(cost -> cost.isPaid() ? cost.getPaidCost() : cost.getEstimatedCost()).filter(amount -> amount != null)
                .reduce(ZERO, BigDecimal::add);
    }

    private static int withoutCost(Ledger ledger, List<VisionStep> steps) {
        return (int) steps.stream().filter(ledger::hasNoCost).count();
    }

    private static StepCostResponse toResponse(StepCost cost) {
        return new StepCostResponse(cost.getStepId(), cost.getCurrency(), cost.getEstimatedCost(), cost.getPaidCost(), cost.getPaidOn());
    }
}
