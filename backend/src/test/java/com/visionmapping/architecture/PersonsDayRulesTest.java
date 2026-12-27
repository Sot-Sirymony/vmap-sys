package com.visionmapping.architecture;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

/**
 * V111 (FR-111-06): code about a person's plan reads the day of that person,
 * through a field named {@code personClock} or {@code GrowthClock.today(clock, user)}.
 * Only the files below may read the server's day: limits, cleaning up, the
 * administrator's figures and the rules themselves. A new one fails here first.
 */
class PersonsDayRulesTest {

    private static final Path MAIN_SOURCES = Path.of("src/main/java/com/visionmapping");

    private static final Set<String> SERVER_DAY = Set.of(
            // The AI limits of a day and a month, and the budget: one day for everybody.
            "service/AiSettingsService.java",
            "service/ai/AiAccessService.java",
            "service/ai/AiBudgetWatch.java",
            "service/ai/GetHelpAssistantService.java",
            // Cleaning up, and figures over everybody.
            "service/StreamlineResults.java",
            "service/batch/PlanBatchMetricsService.java",
            "service/reminder/ReminderCleanupJob.java",
            // The server's zone only for a person who has none, and in the name of a backup file.
            "entity/CommunicationMessage.java",
            "entity/ObstacleHelper.java",
            "excel/ExcelService.java",
            "service/ai/AiModuleService.java",
            // Where the person's zone is worked out, and a check that is given the person's clock.
            "service/support/GrowthClock.java",
            "service/support/ServiceSupport.java");

    private static final Pattern READS_SERVER_DAY = Pattern.compile(
            "\\b(LocalDate|LocalDateTime|LocalTime|ZonedDateTime|YearMonth|Year)\\.now\\((this\\.)?clock\\)|\\bclock\\.getZone\\(\\)"
                    + "|ZoneId\\.systemDefault\\(\\)");

    @Test
    void onlyTheListedFilesReadTheServersDay() throws IOException {
        Set<String> found = new TreeSet<>();
        try (Stream<Path> files = Files.walk(MAIN_SOURCES)) {
            for (Path file : files.filter(path -> path.toString().endsWith(".java")).toList()) {
                if (READS_SERVER_DAY.matcher(Files.readString(file)).find()) {
                    found.add(MAIN_SOURCES.relativize(file).toString().replace('\\', '/'));
                }
            }
        }
        assertThat(found).as("files that read the server's day; use personClock or GrowthClock.today(clock, user) for a person's plan")
                .containsExactlyInAnyOrderElementsOf(SERVER_DAY);
    }
}
