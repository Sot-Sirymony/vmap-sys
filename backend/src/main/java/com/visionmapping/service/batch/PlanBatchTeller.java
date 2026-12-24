package com.visionmapping.service.batch;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.PlanBatch;
import com.visionmapping.entity.PlanBatchItem;
import com.visionmapping.entity.PlanBatchItem.State;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.PlanBatchItemRepository;
import com.visionmapping.repository.PlanBatchRepository;
import com.visionmapping.service.ai.AssistantBatchSummary;
import com.visionmapping.service.push.PushNotifier;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * V90 (FR-90-25, FR-90-27): when a batch of the assistant ends, one message in
 * the chat and, when the person is not looking and has device notifications on,
 * one notification with numbers only. A batch from Claude is told by Claude.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PlanBatchTeller {

    static final Duration WATCHING = Duration.ofSeconds(20);
    private static final Set<PlanBatch.State> ENDED = EnumSet.of(PlanBatch.State.DONE, PlanBatch.State.PARTLY_DONE, PlanBatch.State.CANCELLED);

    private final PlanBatchRepository batches;
    private final PlanBatchItemRepository items;
    private final AppUserRepository users;
    private final AssistantBatchSummary summary;
    private final PushNotifier push;
    private final PlanBatchPerson json;
    private final TransactionTemplate transactions;
    private final Clock clock;

    public void tellEnded() {
        for (Long id : batches.untold(ENDED)) {
            Integer mine = transactions.execute(status -> batches.claimTelling(id, clock.instant()));
            if (mine != null && mine == 1) {
                try {
                    tell(id);
                } catch (RuntimeException failed) {
                    // The card still shows how it ended.
                    log.warn("Could not say that batch {} ended: {}", id, failed.getClass().getSimpleName());
                }
            }
        }
    }

    private void tell(Long id) {
        PlanBatch batch = batches.findById(id).orElseThrow();
        if (batch.getSource() != PlanBatch.Source.ASSISTANT) {
            return;
        }
        AppUser user = users.findById(batch.getUserId()).orElseThrow();
        List<PlanBatchItem> all = items.findByBatchIdOrderByRowNo(id);
        AssistantBatchSummary.Facts facts = new AssistantBatchSummary.Facts(batch.getTitle(), count(all, State.DONE),
                count(all, State.SKIPPED), count(all, State.FAILED), count(all, State.CANCELLED),
                all.stream().filter(item -> item.getState() == State.FAILED).map(this::line).toList());
        if (batch.getConversationId() != null) {
            Long messageId = summary.write(user, batch.getConversationId(), batch.getLanguage(), facts);
            if (messageId != null) {
                transactions.executeWithoutResult(status -> batches.saveSummary(id, messageId));
            }
        }
        notify(batch, user, facts);
    }

    private static long count(List<PlanBatchItem> all, State state) {
        return all.stream().filter(item -> item.getState() == state).count();
    }

    private String line(PlanBatchItem item) {
        PlanBatchPlanner.Shown shown = json.read(item.getShown(), PlanBatchPlanner.Shown.class);
        String what = shown.title() != null ? "\"" + shown.title() + "\"" : PlanBatchPlanner.label(item.getKind());
        return (shown.target() == null ? "" : shown.target() + " ") + what + ": " + reason(item.getMessage());
    }

    private static String reason(@Nullable String message) {
        return message == null ? PlanBatchErrors.TEMPORARY_TEXT : message;
    }

    /** NFR-87: numbers only, never a title. */
    private void notify(PlanBatch batch, AppUser user, AssistantBatchSummary.Facts facts) {
        Instant watched = batch.getWatchedAt();
        boolean watching = watched != null && watched.isAfter(clock.instant().minus(WATCHING));
        if (watching || !push.isConfigured() || user.getReminderPlace() == null || !user.getReminderPlace().device()) {
            return;
        }
        boolean khmer = "km".equals(batch.getLanguage());
        String body = khmer ? "បានរក្សាទុក " + facts.saved() + (facts.failed() == 0 ? "។" : "។ " + facts.failed() + " ត្រូវការអ្នក។")
                : facts.saved() + (facts.saved() == 1 ? " change saved" : " changes saved")
                        + (facts.failed() == 0 ? "." : ", " + facts.failed() + (facts.failed() == 1 ? " needs you." : " need you."));
        push.send(user.getId(), new PushNotifier.Notice("Vision Map", body, "/settings/account#assistant", batch.getLanguage(), "plan-batch",
                List.of()), state -> log.info("Batch {} notification: {}", batch.getId(), state));
    }
}
