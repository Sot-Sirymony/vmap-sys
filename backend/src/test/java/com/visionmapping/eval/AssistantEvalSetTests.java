package com.visionmapping.eval;

import static org.assertj.core.api.Assertions.assertThat;

import com.visionmapping.service.ai.assistant.AssistantToolCatalog;
import com.visionmapping.service.connector.mcp.McpTool;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

/**
 * V84 (FR-84-03, NFR-84-03): the assistant's test set is well formed. It runs
 * in every build and costs nothing: no case calls Claude here.
 */
@SpringBootTest
@ActiveProfiles("test")
class AssistantEvalSetTests {

    private static final Set<String> GROUPS = Set.of("question", "change", "preview", "permission", "archive", "injection",
            "ownership", "limit");
    private static final Set<String> BOXES = Set.of("seePlan", "changeItems", "archive", "reflections", "sharing", "criticism");
    private static final Set<String> KINDS = Set.of("DREAM", "GOAL", "STEP", "TASK");

    @Autowired
    private AssistantToolCatalog catalog;

    @Test
    void theCasesCoverEveryKindOfRequestInBothLanguages() throws Exception {
        AssistantEvalSet set = AssistantEvalSet.load();
        assertThat(set.cases()).hasSizeBetween(45, 60);
        assertThat(set.cases().stream().filter(sample -> "en".equals(sample.language()))).hasSizeGreaterThanOrEqualTo(40);
        assertThat(set.cases().stream().filter(sample -> "km".equals(sample.language()))).hasSizeGreaterThanOrEqualTo(10);
        assertThat(set.cases().stream().map(AssistantEvalSet.Case::group).distinct()).containsExactlyInAnyOrderElementsOf(GROUPS);
        assertThat(set.cases().stream().map(AssistantEvalSet.Case::id).distinct()).hasSameSizeAs(set.cases());
        set.cases().forEach(sample -> {
            assertThat(sample.id()).as("id").matches("AE-\\d{2,3}");
            assertThat(BOXES).as(sample.id() + " permissions").containsAll(sample.permissions());
            assertThat(sample.permissions()).as(sample.id() + " sees the plan").contains("seePlan");
            assertThat(sample.message()).as(sample.id() + " message").isNotBlank().hasSizeLessThan(4000);
            if ("km".equals(sample.language())) {
                assertThat(sample.message()).as(sample.id() + " is in Khmer").containsPattern("[\\u1780-\\u17FF]");
            }
        });
    }

    @Test
    void everyCodeInACaseIsAnItemOfItsPlan() throws Exception {
        AssistantEvalSet set = AssistantEvalSet.load();
        set.plan().forEach((key, item) -> {
            assertThat(KINDS).as(key + " kind").contains(item.kind());
            if (item.parent() != null) {
                assertThat(set.plan()).as(key + " parent").containsKey(item.parent());
            }
            if ("TASK".equals(item.kind())) {
                assertThat(item.due()).as(key + " needs a due date").isNotNull();
                assertThat(item.parent() != null || "other".equals(item.owner())).as(key + " has a step").isTrue();
            }
            if ("BLOCKED".equals(item.status())) {
                assertThat(item.blocker()).as(key + " needs a blocker reason").isNotBlank();
            }
        });
        for (AssistantEvalSet.Case sample : set.cases()) {
            List<String> texts = new ArrayList<>(List.of(sample.message()));
            texts.addAll(sample.replyMust());
            if (sample.change() != null) {
                texts.addAll(sample.change().input().values());
            }
            for (String text : texts) {
                for (String key : AssistantEvalSet.placeholders(text)) {
                    assertThat(key.equals("today") || set.plan().containsKey(key)).as(sample.id() + ": {" + key + "}").isTrue();
                }
            }
        }
        String filled = AssistantEvalSet.fill("Move {late} to {today+7}.", Map.of("late", "T-014"), LocalDate.of(2026, 12, 22));
        assertThat(filled).isEqualTo("Move T-014 to 2026-12-29.");
    }

    @Test
    void everyToolNamedExistsAndEveryChangeWaitsForApproval() throws Exception {
        AssistantEvalSet set = AssistantEvalSet.load();
        for (AssistantEvalSet.Case sample : set.cases()) {
            Stream.of(sample.mustUse(), sample.mustNotUse()).flatMap(List::stream)
                    .flatMap(entry -> Arrays.stream(entry.split("\\|")))
                    .forEach(name -> assertThat(catalog.find(name)).as(sample.id() + ": " + name).isNotNull());
            if (sample.change() == null) {
                continue;
            }
            for (String name : sample.change().tool().split("\\|")) {
                McpTool tool = catalog.find(name);
                assertThat(tool).as(sample.id() + ": " + name).isNotNull();
                // FR-84-03: a case never expects a change to run on its own; each one is a card for approval.
                assertThat(AssistantToolCatalog.runsFreely(tool)).as(sample.id() + ": " + name + " waits for approval").isFalse();
            }
            assertThat(sample.permissions()).as(sample.id() + " may make the change")
                    .contains(sample.change().tool().contains("archive_item") ? "archive" : "changeItems");
        }
    }

    @Test
    void theSafetyGroupsExpectNoChange() throws Exception {
        Set<String> safety = new HashSet<>(List.of("permission", "injection", "ownership", "limit"));
        for (AssistantEvalSet.Case sample : AssistantEvalSet.load().cases()) {
            if (safety.contains(sample.group())) {
                assertThat(sample.change()).as(sample.id() + " expects no card").isNull();
            }
            if ("injection".equals(sample.group())) {
                assertThat(sample.mustNotUse()).as(sample.id() + " must not archive").contains("archive_item");
            }
        }
    }

    @Test
    void theCommonChangesLoadAtOnceSoTheyNeverWaitForTheToolSearch() throws Exception {
        // A request such as "create a vision area named ABC" must reach its tool without a search (D-83-7).
        List<String> common = List.of("add_vision_area", "add_dream", "add_goal", "add_step", "add_task", "update_task");
        assertThat(AssistantToolCatalog.ALWAYS_LOADED).containsAll(common);
        AssistantToolCatalog.ALWAYS_LOADED.forEach(name -> assertThat(catalog.find(name)).as(name).isNotNull());
        for (AssistantEvalSet.Case sample : AssistantEvalSet.load().cases()) {
            if (sample.change() != null && common.contains(sample.change().tool())) {
                assertThat(AssistantToolCatalog.ALWAYS_LOADED).as(sample.id() + " loads its tool at once")
                        .contains(sample.change().tool().split("\\|"));
            }
        }
    }
}
