package com.visionmapping.service;

import static com.visionmapping.entity.HideableEntity.inView;
import com.visionmapping.dto.request.GrowthRequests.FocusScoreRequest;
import com.visionmapping.dto.response.GrowthResponses.TopItem;
import com.visionmapping.dto.response.GrowthResponses.TopThreeResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.DailyFocus;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionStep;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.DailyFocusRepository;
import com.visionmapping.repository.TaskItemRepository;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.GrowthClock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.HashMap;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V66 (D-66-11, D-66-6, GS-FR-15 to GS-FR-17, BR-04, BR-05): today's top 3 is
 * the day's Focus (at most three, BR-55). Each can be scored: the right thing
 * (yes or no), quality 1 to 5, finished (yes or no). Task diligence % is the
 * right-thing items finished divided by the right-thing items, Monday to Sunday.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class TopThreeService {

    private final EntityLookup lookup;
    private final GrowthClock growthClock;
    private final DailyFocusRepository dailyFocusRepository;
    private final VisionStepRepository visionStepRepository;
    private final TaskItemRepository taskItemRepository;

    @Transactional(readOnly = true)
    public TopThreeResponse day(@Nullable LocalDate requested) {
        AppUser user = lookup.currentUser();
        LocalDate date = requested == null ? growthClock.today(user) : requested;
        List<DailyFocus> rows = dailyFocusRepository.findByUser_IdAndFocusDateOrderByPosition(user.getId(), date);
        Map<Long, VisionStep> steps = stepsOf(user.getId(), ids(rows, "STEP")).stream()
                .collect(Collectors.toMap(VisionStep::getId, Function.identity()));
        Map<Long, TaskItem> tasks = tasksOf(user.getId(), ids(rows, "TASK")).stream()
                .collect(Collectors.toMap(TaskItem::getId, Function.identity()));
        List<TopItem> items = new ArrayList<>();
        for (DailyFocus row : rows) {
            if ("STEP".equals(row.getItemKind()) && steps.containsKey(row.getItemId())) {
                VisionStep step = steps.get(row.getItemId());
                items.add(item(row, step.getCode(), step.getTitle(), step.getStatus().name()));
            } else if ("TASK".equals(row.getItemKind()) && tasks.containsKey(row.getItemId())) {
                TaskItem task = tasks.get(row.getItemId());
                items.add(item(row, task.getCode(), task.getTitle(), task.getStatus().name()));
            }
        }
        LocalDate weekStart = GrowthClock.weekStart(date);
        Diligence diligence = diligence(user.getId(), weekStart);
        return new TopThreeResponse(date, items, weekStart, diligence.percent(), diligence.rightThing(), diligence.finished());
    }

    /** GS-FR-15: scores one of the day's top 3. An item not in the day's top 3 answers 404. */
    public TopThreeResponse score(LocalDate date, FocusScoreRequest request) {
        DailyFocus row = dailyFocusRepository.findByUser_IdAndFocusDateOrderByPosition(lookup.userId(), date).stream()
                .filter(focus -> focus.getItemKind().equals(request.kind()) && focus.getItemId().equals(request.itemId()))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("That item is not in the day's top 3."));
        row.setRightThing(request.rightThing());
        row.setQuality(request.quality());
        row.setFinished(request.finished());
        dailyFocusRepository.save(row);
        return day(date);
    }

    /** BR-05: right-thing items finished, over right-thing items, in the week from weekStart. */
    @Transactional(readOnly = true)
    public Diligence diligence(Long userId, LocalDate weekStart) {
        return diligenceOf(dailyFocusRepository.findByUser_IdAndFocusDateBetween(userId, weekStart, weekStart.plusDays(6)));
    }

    /** V130 (FR-130-06): the diligence of each week from firstWeek to lastWeek, with one query. */
    @Transactional(readOnly = true)
    public Map<LocalDate, Diligence> diligenceByWeek(Long userId, LocalDate firstWeek, LocalDate lastWeek) {
        List<DailyFocus> rows = dailyFocusRepository.findByUser_IdAndFocusDateBetween(userId, firstWeek, lastWeek.plusDays(6));
        Map<LocalDate, Diligence> weeks = new HashMap<>();
        for (LocalDate week = firstWeek; !week.isAfter(lastWeek); week = week.plusWeeks(1)) {
            LocalDate start = week;
            weeks.put(start, diligenceOf(rows.stream()
                    .filter(row -> !row.getFocusDate().isBefore(start) && !row.getFocusDate().isAfter(start.plusDays(6)))
                    .toList()));
        }
        return weeks;
    }

    private static Diligence diligenceOf(List<DailyFocus> week) {
        int rightThing = (int) week.stream().filter(row -> Boolean.TRUE.equals(row.getRightThing())).count();
        int finished = (int) week.stream()
                .filter(row -> Boolean.TRUE.equals(row.getRightThing()) && Boolean.TRUE.equals(row.getFinished()))
                .count();
        return new Diligence(rightThing, finished, rightThing == 0 ? null : Math.round(finished * 100f / rightThing));
    }

    /** No right-thing items means no percent, never 0 % or 100 %. */
    public record Diligence(int rightThing, int finished, @Nullable Integer percent) {
    }

    private static TopItem item(DailyFocus row, String code, String title, String status) {
        return new TopItem(row.getItemKind(), row.getItemId(), code, title, status, row.getPosition(), row.getRightThing(),
                row.getQuality(), row.getFinished());
    }

    private List<VisionStep> stepsOf(Long userId, List<Long> ids) {
        return ids.isEmpty() ? List.of() : inView(visionStepRepository.findOwnWithDream(userId, ids));
    }

    private List<TaskItem> tasksOf(Long userId, List<Long> ids) {
        return ids.isEmpty() ? List.of() : inView(taskItemRepository.findOwnWithDream(userId, ids));
    }

    private static List<Long> ids(List<DailyFocus> rows, String kind) {
        return rows.stream().filter(row -> kind.equals(row.getItemKind())).map(DailyFocus::getItemId).toList();
    }
}
