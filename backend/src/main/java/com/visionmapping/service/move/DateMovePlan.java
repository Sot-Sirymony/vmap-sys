package com.visionmapping.service.move;

import com.visionmapping.dto.request.DateMoveRequests;
import com.visionmapping.dto.response.DateMoveResponse.Conflict;
import com.visionmapping.dto.response.DateMoveResponse.MovedItem;
import com.visionmapping.dto.response.DateMoveResponse.LeftOut;
import com.visionmapping.dto.response.DateMoveResponse.Reason;
import com.visionmapping.dto.response.DateMoveResponse.Side;
import com.visionmapping.entity.enums.MoveKind;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.util.Copies;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import org.jspecify.annotations.Nullable;

/**
 * V112 (FR-112-08 to FR-112-11): the one set of rules for moving dates, used
 * by the app and by the Claude connector. It only works the move out; nothing
 * is saved here.
 */
public final class DateMovePlan {

    static final int FIRST_YEAR = 2000;
    static final int LAST_YEAR = 2100;

    /** The new dates of one record; an empty date stays empty. */
    public record Change(DateNode node, @Nullable LocalDate start, @Nullable LocalDate end) {

        public MovedItem item() {
            return new MovedItem(node.kind(), node.id(), node.title(), node.start(), start, node.end(), end);
        }
    }

    /** The move: how far, what changes (parents before children), what stays and what is in the way. */
    public record Result(int days, List<Change> changes, List<LeftOut> leftOut, List<Conflict> conflicts) {

        public Result {
            changes = Copies.list(changes);
            leftOut = Copies.list(leftOut);
            conflicts = Copies.list(conflicts);
        }

        public boolean blocked() {
            return conflicts.stream().anyMatch(Conflict::blocking);
        }

        @Nullable
        public LocalDate lastDay() {
            return changes.stream().map(Change::end).filter(Objects::nonNull).max(Comparator.naturalOrder()).orElse(null);
        }
    }

    private DateMovePlan() {
    }

    public static Result of(PlanTree.Loaded plan, DateMoveRequests.Move request, LocalDate today) {
        DateNode root = plan.require(request.kind(), request.itemId());
        Set<DateNode> scope = new LinkedHashSet<>();
        collect(root, request.withChildren(), scope);
        request.included().forEach(ref -> collect(plan.require(ref.kind(), ref.id()), true, scope));

        List<DateNode> moving = new ArrayList<>();
        List<LeftOut> leftOut = new ArrayList<>();
        for (DateNode node : scope) {
            Reason reason = reasonToStay(node, request.onlyLate(), today);
            if (reason == null) {
                moving.add(node);
            } else {
                leftOut.add(new LeftOut(node.kind(), node.id(), node.title(), reason));
            }
        }
        if (moving.isEmpty()) {
            throw new BusinessRuleException("Nothing here has a date to move.");
        }
        int days = days(request, root, moving);
        Map<DateNode, Change> changes = new LinkedHashMap<>();
        if (days != 0) {
            moving.stream().sorted(Comparator.comparing(DateNode::kind))
                    .forEach(node -> changes.put(node, new Change(node, plus(node.start(), days), plus(node.end(), days))));
        }
        extend(plan, request.extended(), changes);
        return new Result(days, parentsFirst(changes), leftOut, conflicts(changes));
    }

    /** New dates chosen one by one, checked with the same rules. */
    public static Result of(List<Change> changes) {
        Map<DateNode, Change> byNode = new LinkedHashMap<>();
        changes.forEach(change -> byNode.put(change.node(), change));
        return new Result(0, parentsFirst(byNode), List.of(), conflicts(byNode));
    }

    private static void collect(DateNode node, boolean withChildren, Set<DateNode> scope) {
        scope.add(node);
        if (withChildren) {
            node.children().forEach(child -> collect(child, true, scope));
        }
    }

    @Nullable
    private static Reason reasonToStay(DateNode node, boolean onlyLate, LocalDate today) {
        if (node.finished()) {
            return Reason.FINISHED;
        }
        if (node.start() == null && node.end() == null) {
            return Reason.NO_DATE;
        }
        return onlyLate && !node.late(today) ? Reason.NOT_LATE : null;
    }

    private static int days(DateMoveRequests.Move request, DateNode root, List<DateNode> moving) {
        Integer days = request.days();
        LocalDate to = request.toDate();
        if ((days == null) == (to == null)) {
            throw new BusinessRuleException("Give a number of days or a day to move to.");
        }
        if (days != null) {
            return days;
        }
        LocalDate from = request.anchorItem() && root.end() != null ? root.end()
                : moving.stream().map(DateNode::end).filter(Objects::nonNull).min(Comparator.naturalOrder())
                        .orElseThrow(() -> new BusinessRuleException("Nothing here has an end date to move to that day."));
        long between = ChronoUnit.DAYS.between(from, to);
        if (Math.abs(between) > DateMoveRequests.MAX_DAYS) {
            throw new BusinessRuleException("That day is too far away.");
        }
        return (int) between;
    }

    @Nullable
    private static LocalDate plus(@Nullable LocalDate date, int days) {
        if (date == null) {
            return null;
        }
        LocalDate moved = date.plusDays(days);
        requireDate(moved);
        return moved;
    }

    /** FR-112-07: a year outside these is a typing slip. */
    public static void requireDate(LocalDate date) {
        if (date.getYear() < FIRST_YEAR || date.getYear() > LAST_YEAR) {
            throw new BusinessRuleException("Check the year.");
        }
    }

    /** "Extend {parent} to {date}": lowest parents first, so a goal sees its step's new date. A fixed one stays. */
    private static void extend(PlanTree.Loaded plan, List<DateMoveRequests.MoveRef> refs, Map<DateNode, Change> changes) {
        refs.stream().sorted(Comparator.comparing(DateMoveRequests.MoveRef::kind, Comparator.reverseOrder())).forEach(ref -> {
            DateNode node = plan.require(ref.kind(), ref.id());
            if (node.fixedSchedule()) {
                return;
            }
            LocalDate latest = node.children().stream().map(child -> endAfter(child, changes))
                    .filter(Objects::nonNull).max(Comparator.naturalOrder()).orElse(null);
            LocalDate end = endAfter(node, changes);
            if (latest != null && end != null && latest.isAfter(end)) {
                Change old = changes.get(node);
                changes.put(node, new Change(node, old == null ? node.start() : old.start(), latest));
            }
        });
    }

    @Nullable
    static LocalDate endAfter(DateNode node, Map<DateNode, Change> changes) {
        Change change = changes.get(node);
        return change == null ? node.end() : change.end();
    }

    private static List<Change> parentsFirst(Map<DateNode, Change> changes) {
        return changes.values().stream().sorted(Comparator.comparing((Change change) -> change.node().kind())).toList();
    }

    /**
     * Only what the move makes worse: a child that already ended after its
     * parent by as much is left alone (BR-112-2 keeps every distance). One line
     * for each parent, naming its latest child.
     */
    static List<Conflict> conflicts(Map<DateNode, Change> changes) {
        Set<DateNode> parents = new LinkedHashSet<>();
        changes.keySet().forEach(node -> {
            if (node.kind() != MoveKind.TASK) {
                parents.add(node);
            }
            DateNode parent = node.parent();
            if (parent != null) {
                parents.add(parent);
            }
        });
        List<Conflict> found = new ArrayList<>();
        for (DateNode parent : parents) {
            LocalDate parentEnd = endAfter(parent, changes);
            if (parentEnd == null) {
                continue;
            }
            parent.children().stream()
                    .filter(child -> worse(parent, child, changes))
                    .max(Comparator.comparing((DateNode child) -> Objects.requireNonNull(endAfter(child, changes))))
                    .ifPresent(child -> found.add(conflict(parent, child, parentEnd, changes)));
        }
        return found;
    }

    private static boolean worse(DateNode parent, DateNode child, Map<DateNode, Change> changes) {
        LocalDate parentEnd = endAfter(parent, changes);
        LocalDate childEnd = endAfter(child, changes);
        if (parentEnd == null || childEnd == null || !childEnd.isAfter(parentEnd)) {
            return false;
        }
        LocalDate oldParent = parent.end();
        LocalDate oldChild = child.end();
        long before = oldParent == null || oldChild == null ? 0 : Math.max(0, ChronoUnit.DAYS.between(oldParent, oldChild));
        return ChronoUnit.DAYS.between(parentEnd, childEnd) > before;
    }

    private static Conflict conflict(DateNode parent, DateNode child, LocalDate parentEnd, Map<DateNode, Change> changes) {
        boolean fixed = parent.fixedSchedule();
        // The server refuses a parent saved before its child; a child past its parent is allowed.
        boolean blocking = changes.containsKey(parent) && !fixed;
        LocalDate childEnd = Objects.requireNonNull(endAfter(child, changes));
        return new Conflict(blocking,
                new Side(parent.kind(), parent.id(), parent.title(), parentEnd),
                new Side(child.kind(), child.id(), child.title(), childEnd),
                fixed, !fixed, !changes.containsKey(child) && !child.finished());
    }
}
