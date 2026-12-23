package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.config.ScheduledTaskHolder;

/**
 * The timers that run every hour or more often are off in the tests (application.yml, profile "test"). When one went
 * off in the middle of a run, it sent another test's reminder and made a test fail that had nothing to do with it.
 */
class TestTimersOffTests extends ReminderFlowSupport {

    @Autowired
    private List<ScheduledTaskHolder> holders;

    @Test
    void theFrequentTimersDoNotRunDuringTests() {
        List<String> timers = holders.stream().flatMap(holder -> holder.getScheduledTasks().stream())
                .map(Object::toString).toList();

        // The nightly ones are still there, so this list is the real one.
        assertThat(timers).anyMatch(timer -> timer.contains("ReminderCleanupJob"));
        assertThat(timers).noneMatch(timer -> timer.contains("ReminderJob.") || timer.contains("AiBudgetWatch.")
                || timer.contains("TaskRepeatJob.") || timer.contains("PlanBatchWorker."));
    }
}
