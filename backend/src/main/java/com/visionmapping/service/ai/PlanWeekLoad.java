package com.visionmapping.service.ai;

import com.visionmapping.dto.response.PlanScheduleResponses.LoadWeek;
import com.visionmapping.service.ai.PlanDates.Node;
import com.visionmapping.service.ai.PlanDates.StepNode;
import com.visionmapping.service.support.WorkDays;
import com.visionmapping.util.Copies;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.BiFunction;
import java.util.function.Function;
import org.jspecify.annotations.Nullable;

/**
 * V76 (FR-76-35, D-76-6): hours a week. An item's hours are spread evenly over
 * the working days from its start to its due date, so a long piece of work
 * fills several weeks instead of the one it is due in. Hours that fell before
 * this week are not shown.
 */
final class PlanWeekLoad {

    static final int WEEKS_SHOWN = 26;
    /** About ten years, so a far date never makes a huge answer. */
    private static final int MAX_WEEKS = 520;
    private static final int MAX_ROUNDS = 300;
    private static final int MORE_TIME_WEEKS = 156;
    /** Rounding: a week is full only when it is over by more than this. */
    private static final double SLACK = 0.05;

    /** One saved piece of work: when it opens, when it is due, and its hours. */
    record Work(LocalDate start, LocalDate due, double hours) {
    }

    private final PlanDates plan;
    private final List<Work> saved;
    private final WorkDays workDays;
    private final double limit;
    private final LocalDate monday;

    PlanWeekLoad(PlanDates plan, List<Work> saved, WorkDays workDays, @Nullable BigDecimal hoursPerWeek) {
        this.plan = plan;
        this.saved = List.copyOf(saved);
        this.workDays = workDays;
        this.limit = hoursPerWeek == null ? Double.MAX_VALUE : hoursPerWeek.doubleValue();
        this.monday = plan.today.with(DayOfWeek.MONDAY);
    }

    /** The working days between two dates, week by week from the week with index {@code first}. */
    private record Span(int first, List<Integer> daysByWeek, int days) {

        Span {
            daysByWeek = Copies.list(daysByWeek);
        }

        void addTo(double[] weeks, double hours) {
            for (int index = 0; index < daysByWeek.size(); index++) {
                weeks[first + index] += hours * daysByWeek.get(index) / days;
            }
        }
    }

    /** What a {@link Span} depends on, besides the plan's own first week and work days. */
    private record SpanKey(LocalDate start, LocalDate due) {
    }

    /** Adds the work's share of each week from monday on; weeks past the end of the array are left out. */
    static void add(double[] weeks, LocalDate monday, Work work, WorkDays workDays) {
        span(monday, work.start(), work.due(), workDays, weeks.length).addTo(weeks, work.hours());
    }

    private static Span span(LocalDate monday, LocalDate opens, LocalDate due, WorkDays workDays, int length) {
        LocalDate start = opens.isAfter(due) ? due : opens;
        int days = workingDays(start, due, workDays);
        if (days == 0) {
            long index = ChronoUnit.WEEKS.between(monday, due.with(DayOfWeek.MONDAY));
            return index >= 0 && index < length ? new Span((int) index, List.of(1), 1) : new Span(0, List.of(), 1);
        }
        LocalDate week = start.isBefore(monday) ? monday : start.with(DayOfWeek.MONDAY);
        long first = ChronoUnit.WEEKS.between(monday, week);
        List<Integer> daysByWeek = new ArrayList<>();
        for (; !week.isAfter(due) && first + daysByWeek.size() < length; week = week.plusWeeks(1)) {
            LocalDate from = start.isAfter(week) ? start : week;
            LocalDate to = due.isBefore(week.plusDays(6)) ? due : week.plusDays(6);
            daysByWeek.add(workingDays(from, to, workDays));
        }
        return new Span((int) Math.min(first, length), daysByWeek, days);
    }

    private static int workingDays(LocalDate from, LocalDate to, WorkDays workDays) {
        long days = ChronoUnit.DAYS.between(from, to) + 1;
        int count = (int) (days / 7) * workDays.perWeek();
        for (LocalDate day = from; day.isBefore(from.plusDays(days % 7)); day = day.plusDays(1)) {
            count += workDays.works(day) ? 1 : 0;
        }
        return count;
    }

    private Work work(Node item) {
        StepNode step = PlanDates.stepOf(item);
        return new Work(step.opens(plan.today), item.date, PlanDates.hoursOf(item));
    }

    private List<Node> counted() {
        return plan.work().stream().filter(item -> item.date != null && PlanDates.hoursOf(item) > 0).toList();
    }

    private double[] savedWeeks(int length) {
        double[] weeks = new double[length];
        saved.forEach(work -> add(weeks, monday, work, workDays));
        return weeks;
    }

    private double[] draftWeeks(int length) {
        double[] weeks = new double[length];
        counted().forEach(item -> add(weeks, monday, work(item), workDays));
        return weeks;
    }

    /** Weeks from this one to the plan's last date. */
    private int length() {
        LocalDate last = plan.newItems().stream().map(item -> item.date).filter(date -> date != null && !date.isBefore(plan.today))
                .max(LocalDate::compareTo).orElse(plan.today);
        if (plan.dreamDate != null && plan.dreamDate.isAfter(last)) {
            last = plan.dreamDate;
        }
        return (int) Math.min(MAX_WEEKS, ChronoUnit.WEEKS.between(monday, last.with(DayOfWeek.MONDAY)) + 1);
    }

    List<LoadWeek> weeks() {
        double[] savedWeeks = savedWeeks(length());
        double[] draftWeeks = draftWeeks(length());
        List<LoadWeek> weeks = new ArrayList<>();
        for (int index = 0; index < Math.min(WEEKS_SHOWN, savedWeeks.length); index++) {
            weeks.add(new LoadWeek(monday.plusWeeks(index), rounded(savedWeeks[index]), rounded(draftWeeks[index]),
                    draftWeeks[index] > 0 && savedWeeks[index] + draftWeeks[index] > limit + SLACK));
        }
        return weeks;
    }

    /** The hours in the weeks after the last one shown. */
    BigDecimal later() {
        return rounded(Arrays.stream(savedWeeks(length())).skip(WEEKS_SHOWN).sum() + Arrays.stream(draftWeeks(length())).skip(WEEKS_SHOWN).sum());
    }

    int withoutHours() {
        return (int) plan.work().stream().filter(item -> PlanDates.hoursOf(item) <= 0).count();
    }

    int withoutDate() {
        return (int) plan.newItems().stream().filter(item -> item.date == null).count();
    }

    boolean anyFull() {
        return over(savedWeeks(length()), draftWeeks(length())) > 0;
    }

    /** The hours over the limit, in the weeks that hold new work. */
    private double over(double[] savedWeeks, double[] draftWeeks) {
        double over = 0;
        for (int index = 0; index < savedWeeks.length; index++) {
            double extra = savedWeeks[index] + draftWeeks[index] - limit;
            over += draftWeeks[index] > 0 && extra > SLACK ? extra : 0;
        }
        return over;
    }

    /**
     * FR-76-38, Spread the work: moves new work later, inside its step's or goal's date, one move at a time, always
     * the move that takes the most hours out of full weeks. A step never moves past one that waits for it.
     */
    void spread() {
        int length = length();
        double[] savedWeeks = savedWeeks(length);
        List<Node> items = new ArrayList<>(counted());
        // The same dates come back for every item and round, and counting their working days is the slow part.
        Map<SpanKey, Span> spans = new HashMap<>();
        BiFunction<LocalDate, LocalDate, Span> spanOf = (start, due) -> spans.computeIfAbsent(new SpanKey(start, due),
                key -> span(monday, key.start(), key.due(), workDays, length));
        for (int round = 0; round < MAX_ROUNDS; round++) {
            double[] draftWeeks = draftWeeks(length);
            double now = over(savedWeeks, draftWeeks);
            if (now <= 0) {
                return;
            }
            Node best = null;
            LocalDate bestDate = null;
            double least = now - SLACK;
            for (Node item : items) {
                double[] without = draftWeeks.clone();
                Work work = work(item);
                spanOf.apply(work.start(), work.due()).addTo(without, -work.hours());
                LocalDate latest = latest(item, length);
                for (LocalDate day = workDays.onOrBefore(item.date.plusWeeks(1)); !day.isAfter(latest); day = day.plusWeeks(1)) {
                    double[] with = without.clone();
                    spanOf.apply(work.start(), day).addTo(with, work.hours());
                    double over = over(savedWeeks, with);
                    if (over < least) {
                        least = over;
                        best = item;
                        bestDate = day;
                    }
                }
            }
            if (best == null) {
                return;
            }
            LocalDate before = best.date;
            best.date = bestDate;
            // The steps that wait for it open later now, so the real answer may differ from the estimate.
            if (over(savedWeeks, draftWeeks(length)) > now - SLACK) {
                best.date = before;
                items.remove(best);
            }
        }
    }

    private LocalDate latest(Node item, int length) {
        LocalDate parent = plan.latest(item);
        LocalDate latest = parent == null ? monday.plusWeeks(length) : parent;
        if (item instanceof StepNode) {
            for (LocalDate waiting : plan.steps().filter(step -> step.waitsFor == item && step.date != null).map(step -> step.date).toList()) {
                latest = waiting.isBefore(latest) ? waiting : latest;
            }
        }
        return latest;
    }

    /**
     * FR-76-38, Give me more time: the earliest later date for the dream, in whole weeks, with which no week is too
     * full when every new date keeps its place in the plan. False, and nothing changed, when there is none.
     */
    boolean moreTime() {
        List<Node> items = plan.newItems().stream().filter(item -> item.date != null).toList();
        Map<Node, LocalDate> before = new HashMap<>();
        items.forEach(item -> before.put(item, item.date));
        LocalDate end = plan.dreamDate;
        if (end == null || !end.isAfter(plan.today)) {
            return false;
        }
        double days = ChronoUnit.DAYS.between(plan.today, end);
        for (int weeks = 1; weeks <= MORE_TIME_WEEKS; weeks++) {
            plan.dreamDate = end.plusWeeks(weeks);
            double factor = (days + weeks * 7) / days;
            stretch(items, item -> plan.today.plusDays(Math.round(ChronoUnit.DAYS.between(plan.today, before.get(item)) * factor)));
            if (!anyFull()) {
                return true;
            }
        }
        plan.dreamDate = end;
        items.forEach(item -> item.date = before.get(item));
        return false;
    }

    private void stretch(List<Node> items, Function<Node, LocalDate> later) {
        // Parents first, so a child is held inside its parent's new date.
        for (Node item : items) {
            LocalDate day = later.apply(item);
            LocalDate latest = plan.latest(item);
            if (latest != null && day.isAfter(latest)) {
                day = latest;
            }
            LocalDate working = workDays.onOrBefore(day);
            LocalDate waited = item instanceof StepNode step ? step.waitedDate() : null;
            boolean fits = !working.isBefore(plan.today) && (waited == null || !working.isBefore(waited));
            item.date = fits ? working : day;
        }
    }

    static BigDecimal rounded(double hours) {
        return BigDecimal.valueOf(hours).setScale(1, RoundingMode.HALF_UP);
    }
}
