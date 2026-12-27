package com.visionmapping.service;

import com.visionmapping.dto.request.DateMoveRequests;
import com.visionmapping.dto.response.DateMoveResponse;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.MoveKind;
import com.visionmapping.service.move.DateMovePlan;
import com.visionmapping.service.move.DateMoveUndo;
import com.visionmapping.service.move.DateNode;
import com.visionmapping.service.move.PlanTree;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.PlanDates;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V112 (FR-112-08, BR-112-3): shows and saves a move of a whole branch, or
 * several new dates, in one transaction: all of it or nothing. Only dates
 * change, so progress and statuses are left as they are.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class MoveDatesService {

    private final PlanTree planTree;
    private final DateMoveUndo undoTokens;
    private final EntityLookup lookup;
    private final Clock personClock;

    @Transactional(readOnly = true)
    public DateMoveResponse preview(DateMoveRequests.Move request) {
        PlanTree.Loaded plan = planTree.load(lookup.userId());
        return response(plan, request, DateMovePlan.of(plan, request, today()), false, null);
    }

    /** Saves the move, unless a date does not fit: then nothing changes and the items in the way are named. */
    public DateMoveResponse move(DateMoveRequests.Move request) {
        Long userId = lookup.userId();
        PlanTree.Loaded plan = planTree.load(userId);
        DateMovePlan.Result result = DateMovePlan.of(plan, request, today());
        if (result.blocked() || result.changes().isEmpty()) {
            return response(plan, request, result, false, null);
        }
        return response(plan, request, result, true, apply(plan, userId, result.changes()));
    }

    /** FR-112-24: several dates at once, with the same rules and the same Undo. */
    public DateMoveResponse setDates(DateMoveRequests.Dates request) {
        Long userId = lookup.userId();
        PlanTree.Loaded plan = planTree.load(userId);
        List<DateMovePlan.Change> changes = request.items().stream().map(item -> {
            DateNode node = plan.require(item.kind(), item.id());
            LocalDate start = item.startDate() != null ? item.startDate() : node.start();
            PlanDates.requireStartNotAfterTarget(start, item.endDate());
            DateMovePlan.requireDate(item.endDate());
            return new DateMovePlan.Change(node, start, item.endDate());
        }).toList();
        DateMovePlan.Result result = DateMovePlan.of(changes);
        if (result.blocked()) {
            return response(plan, null, result, false, null);
        }
        return response(plan, null, result, true, apply(plan, userId, result.changes()));
    }

    /** FR-112-15: brings back every date that still is as the move left it. */
    public DateMoveResponse.MoveUndone undo(DateMoveRequests.UndoMove request) {
        Long userId = lookup.userId();
        PlanTree.Loaded plan = planTree.load(userId);
        int restored = 0;
        List<DateMoveResponse.Kept> kept = new ArrayList<>();
        for (DateMoveUndo.Entry entry : undoTokens.read(request.undoToken(), userId)) {
            DateNode node = plan.find(entry.kind(), entry.id());
            if (node == null) {
                continue;
            }
            boolean startStays = !Objects.equals(entry.fromStart(), entry.toStart()) && !Objects.equals(node.start(), entry.toStart());
            boolean endStays = !Objects.equals(entry.fromEnd(), entry.toEnd()) && !Objects.equals(node.end(), entry.toEnd());
            LocalDate start = Objects.equals(node.start(), entry.toStart()) ? entry.fromStart() : node.start();
            LocalDate end = Objects.equals(node.end(), entry.toEnd()) ? entry.fromEnd() : node.end();
            if (startStays || endStays) {
                kept.add(new DateMoveResponse.Kept(node.kind(), node.id(), node.title(), node.start(), node.end()));
            }
            if (!Objects.equals(start, node.start()) || !Objects.equals(end, node.end())) {
                save(plan, node, start, end);
                restored++;
                if (entry.delayed() && !endStays) {
                    VisionStep step = plan.step(node.id());
                    step.setOverdueReschedules(Math.max(0, step.getOverdueReschedules() - 1));
                }
            }
        }
        return new DateMoveResponse.MoveUndone(restored, kept);
    }

    private String apply(PlanTree.Loaded plan, Long userId, List<DateMovePlan.Change> changes) {
        List<DateMoveUndo.Entry> entries = new ArrayList<>();
        for (DateMovePlan.Change change : changes) {
            DateNode node = change.node();
            // BR-112-6: moving a late step counts as one delay, also when it moves with its goal.
            boolean delayed = node.kind() == MoveKind.STEP && node.late(today())
                    && !Objects.equals(node.end(), change.end());
            if (delayed) {
                VisionStep step = plan.step(node.id());
                step.setOverdueReschedules(step.getOverdueReschedules() + 1);
            }
            save(plan, node, change.start(), change.end());
            entries.add(new DateMoveUndo.Entry(node.kind(), node.id(), node.start(), change.start(), node.end(),
                    change.end(), delayed));
        }
        return undoTokens.write(userId, entries);
    }

    private static void save(PlanTree.Loaded plan, DateNode node, @Nullable LocalDate start, @Nullable LocalDate end) {
        switch (node.kind()) {
            case DREAM -> {
                Dream dream = plan.dream(node.id());
                dream.setStartDate(start);
                dream.setTargetDate(end);
            }
            case GOAL -> {
                Goal goal = plan.goal(node.id());
                goal.setStartDate(start);
                goal.setTargetDate(end);
            }
            case STEP -> {
                VisionStep step = plan.step(node.id());
                step.setStartDate(start);
                step.setTargetDate(end);
            }
            case TASK -> {
                TaskItem task = plan.task(node.id());
                task.moveDates(start, end);
            }
        }
    }

    private static DateMoveResponse response(PlanTree.Loaded plan, DateMoveRequests.@Nullable Move request,
                                             DateMovePlan.Result result, boolean saved, @Nullable String undoToken) {
        LocalDate commitment = request != null && request.kind() == MoveKind.DREAM
                ? plan.dream(request.itemId()).getCommitmentStartDate() : null;
        return new DateMoveResponse(saved, result.days(), result.lastDay(),
                result.changes().stream().map(DateMovePlan.Change::item).toList(), result.leftOut(), result.conflicts(),
                commitment, undoToken);
    }

    private LocalDate today() {
        return LocalDate.now(personClock);
    }
}
