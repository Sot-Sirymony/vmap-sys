package com.visionmapping.service.reminder;

import com.visionmapping.dto.request.TaskItemRequest;
import com.visionmapping.dto.request.VisionStepRequest;
import com.visionmapping.dto.response.DailyPlanResponse.ItemRef;
import com.visionmapping.dto.response.DailyPlanResponse.Kind;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.ReminderLink;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.entity.enums.ReminderAction;
import com.visionmapping.entity.enums.ReminderChoice;
import com.visionmapping.entity.enums.ReminderKind;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.ReminderLinkRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.security.ActingAs;
import com.visionmapping.service.DailyPlanService;
import com.visionmapping.service.TaskItemService;
import com.visionmapping.service.VisionStepService;
import com.visionmapping.service.support.ProgressOverride;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V87 (FR-87-13, FR-87-14): the change behind a reminder's link and its Undo.
 * Each runs in one transaction with the link's own mark, so a change the app
 * refuses leaves the link unused. The change goes through the same services as
 * in the app, as the link's person.
 */
@Service
@RequiredArgsConstructor
class ReminderLinkActions {

    /** V118 (FR-118-27): "Pause for a week". */
    static final int PAUSE_DAYS = 7;

    /** The item as the page and the rules need it. */
    record Target(Kind kind, Long id, String title, @Nullable LocalDate day, WorkStatus status, @Nullable LocalDate stepDay) {

        String openPath() {
            return (kind == Kind.TASK ? "/tasks/" : "/steps/") + id;
        }
    }

    /** What Undo needs: where the item was, where the press put it, and whether it was in the day's Focus. */
    private record Before(WorkStatus status, BigDecimal progress, @Nullable LocalDate day, @Nullable LocalDate movedTo,
            @Nullable LocalDate focusDay, int focusPosition) {

        String saved() {
            return String.join("|", status.name(), progress.toPlainString(), text(day), text(movedTo), text(focusDay), String.valueOf(focusPosition));
        }

        static Before read(String saved) {
            String[] part = saved.split("\\|", -1);
            return new Before(WorkStatus.valueOf(part[0]), new BigDecimal(part[1]), date(part[2]), date(part[3]), date(part[4]),
                    Integer.parseInt(part[5]));
        }

        private static String text(@Nullable LocalDate date) {
            return date == null ? "" : date.toString();
        }

        @Nullable
        private static LocalDate date(String text) {
            return text.isEmpty() ? null : LocalDate.parse(text);
        }
    }

    private final ReminderLinkRepository links;
    private final ReminderCounts counts;
    private final TaskItemRepository tasks;
    private final VisionStepRepository steps;
    private final TaskItemService taskService;
    private final VisionStepService stepService;
    private final DailyPlanService dailyPlan;
    private final Clock clock;

    @Transactional(readOnly = true)
    public Optional<Target> target(ReminderLink link) {
        return Kind.TASK.name().equals(link.getItemKind())
                ? task(link).map(task -> new Target(Kind.TASK, task.getId(), task.getTitle(), task.getDueDate(), task.getStatus(),
                        task.getStep().getTargetDate()))
                : step(link).map(step -> new Target(Kind.STEP, step.getId(), step.getTitle(), step.getTargetDate(), step.getStatus(), null));
    }

    /** False when someone else's press was first. */
    @Transactional
    public boolean press(Long linkId, ReminderChoice choice, boolean nextMonday) {
        if (links.use(linkId, Instant.now(clock)) == 0) {
            return false;
        }
        ReminderLink link = links.findById(linkId).orElseThrow();
        if (link.getAction() == ReminderAction.TURN_OFF) {
            link.setBeforeState(fewer(link, choice));
            link.setChoice(choice);
            counts.chose(link.getUser(), link.getChannel(), counted(choice));
            return true;
        }
        String before = ActingAs.user(link.getUser(), () -> change(link, nextMonday).saved());
        counts.used(link.getUser(), link.getChannel());
        // Read again: saving the Focus clears what this transaction had loaded, and the link with it.
        links.findById(linkId).orElseThrow().setBeforeState(before);
        return true;
    }

    /** False when it was undone already, or the item changed after the press, so nothing newer is overwritten. */
    @Transactional
    public boolean undo(Long linkId) {
        ReminderLink link = links.findById(linkId).orElseThrow();
        if (link.getAction() == ReminderAction.TURN_OFF) {
            if (!asChosen(link) || links.undo(linkId, Instant.now(clock)) == 0) {
                return false;
            }
            ReminderLink undone = links.findById(linkId).orElseThrow();
            if (choice(undone) == ReminderChoice.PAUSE) {
                undone.getUser().setRemindersPausedUntil(pausedBefore(undone));
            } else {
                switchesBefore(undone).applyTo(undone.getUser());
            }
            counts.undone(undone.getUser(), undone.getChannel(), counted(choice(undone)));
            return true;
        }
        Before before = Before.read(link.getBeforeState());
        boolean asLeft = target(link).filter(target -> before.movedTo() == null ? target.status() == WorkStatus.COMPLETED
                : before.movedTo().equals(target.day()) && target.status() == before.status()).isPresent();
        if (!asLeft || links.undo(linkId, Instant.now(clock)) == 0) {
            return false;
        }
        ReminderLink undone = links.findById(linkId).orElseThrow();
        return ActingAs.user(undone.getUser(), () -> putBack(undone, before));
    }

    /** V118 (FR-118-27): makes the reminders fewer, and answers what Undo needs: the switches and an earlier pause. */
    private String fewer(ReminderLink link, ReminderChoice choice) {
        AppUser user = link.getUser();
        ReminderSwitches switches = ReminderSwitches.of(user);
        String before = switches.saved() + ";" + (user.getRemindersPausedUntil() == null ? "" : user.getRemindersPausedUntil());
        switch (choice) {
            case ALL -> ReminderSwitches.off().applyTo(user);
            case KIND -> {
                if (link.getMessageKind() == null) {
                    throw new BusinessRuleException("This link does not say which kind of reminder it is about.");
                }
                switches.without(link.getMessageKind()).applyTo(user);
            }
            case PAUSE -> user.setRemindersPausedUntil(LocalDate.now(clock.withZone(zone(user))).plusDays(PAUSE_DAYS));
        }
        return before;
    }

    /** The switches or the pause are still as this link left them, so Undo overwrites nothing newer. */
    private static boolean asChosen(ReminderLink link) {
        AppUser user = link.getUser();
        return switch (choice(link)) {
            case ALL -> ReminderSwitches.of(user).isOff();
            case KIND -> ReminderSwitches.of(user).equals(switchesBefore(link).without(link.getMessageKind()));
            case PAUSE -> LocalDate.ofInstant(link.getUsedAt(), zone(user)).plusDays(PAUSE_DAYS).equals(user.getRemindersPausedUntil());
        };
    }

    static ReminderChoice choice(ReminderLink link) {
        return link.getChoice() == null ? ReminderChoice.ALL : link.getChoice();
    }

    private static ReminderKind counted(ReminderChoice choice) {
        return switch (choice) {
            case ALL -> ReminderKind.TURNED_OFF;
            case KIND -> ReminderKind.LESS;
            case PAUSE -> ReminderKind.PAUSED;
        };
    }

    private static ReminderSwitches switchesBefore(ReminderLink link) {
        return ReminderSwitches.read(link.getBeforeState().split(";", -1)[0]);
    }

    @Nullable
    private static LocalDate pausedBefore(ReminderLink link) {
        String day = link.getBeforeState().split(";", -1)[1];
        return day.isEmpty() ? null : LocalDate.parse(day);
    }

    private Before change(ReminderLink link, boolean nextMonday) {
        boolean move = link.getAction() == ReminderAction.MOVE;
        LocalDate today = LocalDate.now(clock.withZone(zone(link.getUser())));
        // BR-87-4: the day after the press, not after the email. V112 (FR-112-34): or the Monday after it.
        LocalDate to = movedTo(today, nextMonday);
        List<ItemRef> focus = move ? focus(link.getUser(), today) : List.of();
        int position = positionOf(link, focus);
        Before before;
        if (Kind.TASK.name().equals(link.getItemKind())) {
            TaskItem task = task(link).orElseThrow();
            before = new Before(task.getStatus(), task.getProgressPercent(), task.getDueDate(), move ? to : null,
                    position < 0 ? null : today, position);
            if (move) {
                taskService.updateTask(task.getId(), request(task, to, task.getStatus(), task.getProgressPercent()));
            } else {
                taskService.updateTaskStatus(task.getId(), WorkStatus.COMPLETED);
            }
        } else {
            VisionStep step = step(link).orElseThrow();
            before = new Before(step.getStatus(), step.getProgressPercent(), step.getTargetDate(), move ? to : null,
                    position < 0 ? null : today, position);
            if (move) {
                stepService.updateStep(step.getId(), request(step, to));
            } else {
                stepService.updateStepStatus(step.getId(), WorkStatus.COMPLETED, ProgressOverride.NONE);
            }
        }
        if (position >= 0) {
            // V55 (FR-55-07): a moved Focus item leaves the Focus, as in the app.
            dailyPlan.saveFocus(today, focus.stream().filter(item -> !same(link, item)).toList());
        }
        return before;
    }

    /** Where a Move link puts an item when it is pressed on this day. */
    static LocalDate movedTo(LocalDate today, boolean nextMonday) {
        return nextMonday ? today.with(TemporalAdjusters.next(DayOfWeek.MONDAY)) : today.plusDays(1);
    }

    private boolean putBack(ReminderLink link, Before before) {
        if (Kind.TASK.name().equals(link.getItemKind())) {
            TaskItem task = task(link).orElseThrow();
            taskService.updateTask(task.getId(), request(task, before.day(), before.status(), before.progress()));
        } else if (before.movedTo() != null) {
            VisionStep step = step(link).orElseThrow();
            stepService.updateStep(step.getId(), request(step, before.day()));
        } else {
            stepService.updateStepStatus(link.getItemId(), before.status(), ProgressOverride.NONE);
        }
        if (before.focusDay() != null) {
            List<ItemRef> focus = new ArrayList<>(focus(link.getUser(), before.focusDay()));
            // A Focus filled in the meantime stays as the person left it.
            if (focus.size() < 3) {
                focus.add(Math.min(before.focusPosition(), focus.size()), new ItemRef(Kind.valueOf(link.getItemKind()), link.getItemId(), null));
                dailyPlan.saveFocus(before.focusDay(), focus);
            }
        }
        return true;
    }

    private List<ItemRef> focus(AppUser user, LocalDate day) {
        return dailyPlan.openFocusFor(user, day).stream().map(item -> new ItemRef(item.kind(), item.id(), null)).toList();
    }

    private static int positionOf(ReminderLink link, List<ItemRef> focus) {
        for (int index = 0; index < focus.size(); index++) {
            if (same(link, focus.get(index))) {
                return index;
            }
        }
        return -1;
    }

    private static boolean same(ReminderLink link, ItemRef item) {
        return item.kind().name().equals(link.getItemKind()) && Objects.equals(item.id(), link.getItemId());
    }

    private Optional<TaskItem> task(ReminderLink link) {
        return tasks.findByIdAndUser_Id(link.getItemId(), link.getUser().getId()).filter(task -> !task.isArchived() && task.isInView());
    }

    private Optional<VisionStep> step(ReminderLink link) {
        return steps.findByIdAndUser_Id(link.getItemId(), link.getUser().getId()).filter(step -> !step.isArchived() && step.isInView());
    }

    static ZoneId zone(AppUser user) {
        return Objects.requireNonNull(user.zoneOr(ZoneOffset.UTC));
    }

    private static TaskItemRequest request(TaskItem task, @Nullable LocalDate day, WorkStatus status, BigDecimal progress) {
        return new TaskItemRequest(task.getStep().getId(), task.getTitle(), task.getDescription(), task.getOwner(), task.getPriority(),
                task.getLetterRank(), task.getStartDate(), day, status, progress, task.getEstimatedHours(), task.getActualHours(),
                task.getBlockerReason(), task.getNextAction(), task.getEnergyDemand());
    }

    private static VisionStepRequest request(VisionStep step, @Nullable LocalDate day) {
        return new VisionStepRequest(step.getGoal().getId(), step.getTitle(), step.getDescription(), step.getOwner(), step.getSequenceNumber(),
                step.isComplex(), step.getPriority(), day, step.getStatus(), null, null, null, null, step.getStartDate());
    }
}
