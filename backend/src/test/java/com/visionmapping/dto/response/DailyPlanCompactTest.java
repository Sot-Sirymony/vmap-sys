package com.visionmapping.dto.response;

import static org.assertj.core.api.Assertions.assertThat;

import com.visionmapping.dto.response.DailyPlanResponse.Item;
import com.visionmapping.dto.response.DailyPlanResponse.Kind;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.WorkStatus;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.LongStream;
import org.junit.jupiter.api.Test;

class DailyPlanCompactTest {

    private static final LocalDate DAY = LocalDate.of(2026, 12, 28);

    @Test
    void sendsEachItemOnceAndTheFirstTwentyDone() {
        DailyPlanResponse compact = plan(23).compact(false);

        assertThat(compact.items()).isEmpty();
        assertThat(compact.doneToday()).extracting(Item::id)
                .containsExactlyElementsOf(LongStream.range(0, 20).boxed().toList());
        assertThat(compact.doneTodayMore()).isEqualTo(3);
    }

    @Test
    void sendsAllDoneWhenAsked() {
        DailyPlanResponse compact = plan(23).compact(true);

        assertThat(compact.doneToday()).hasSize(23);
        assertThat(compact.doneTodayMore()).isZero();
    }

    private static DailyPlanResponse plan(int done) {
        List<Item> items = LongStream.range(0, done).mapToObj(id -> new Item(Kind.TASK, id, "T-" + id, "Task", "Me",
                Priority.MEDIUM, DAY, WorkStatus.COMPLETED, false, null, null, null, null, null, false, null, null)).toList();
        return new DailyPlanResponse(DAY, items, null, List.of(), false, null, 0, List.of(), List.of(), List.of(), items,
                null, null, null, null, List.of(), false, List.of(), 0, List.of(), null, null, List.of(), 0, 0);
    }
}
