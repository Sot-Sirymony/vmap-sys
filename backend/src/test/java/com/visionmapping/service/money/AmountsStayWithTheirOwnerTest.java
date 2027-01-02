package com.visionmapping.service.money;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

/**
 * V134 (BR-134-2, BR-134-3, R-5): amounts are read by the owner's own page, the owner's Excel file and the owner's data export,
 * and nothing else: not by the coach pages, shared plans, shared reports, the plan PDF or the Assistant.
 * V150 adds one more owner path: a Claude connection the owner has given the "situation" permission.
 */
class AmountsStayWithTheirOwnerTest {

    private static final Path MAIN = Path.of("src/main/java/com/visionmapping");
    private static final Pattern AMOUNTS = Pattern.compile("\\b(?:StepCost|DreamMoney)\\w*");
    private static final List<String> OWNERS = List.of("controller/DreamMoneyController.java", "controller/StepCostController.java",
             "service/money/", "dto/request/DreamMoneyRequest.java",
            "dto/request/StepCostRequest.java", "dto/response/DreamMoneyResponse.java", "dto/response/StepCostResponse.java",
            "entity/StepCost.java", "entity/DreamMoney.java", "repository/StepCostRepository.java", "repository/DreamMoneyRepository.java",
            "excel/", "dto/response/AccountExportResponse.java", "service/AccountService.java",
            // V150 (FR-150-10 to FR-150-13): the connector, for the owner only, behind the situation permission.
            "service/connector/mcp/McpCatalogSituationKinds.java",
            // Build my plan only writes the cost of the steps it adds.
            "service/ai/PlanBuilderDraftService.java");

    @Test
    void onlyTheOwnersPlacesReadAnAmount() throws IOException {
        try (Stream<Path> files = Files.walk(MAIN)) {
            List<String> others = files.filter(file -> file.toString().endsWith(".java"))
                    .map(file -> MAIN.relativize(file).toString().replace('\\', '/'))
                    .filter(name -> OWNERS.stream().noneMatch(name::startsWith))
                    .filter(name -> AMOUNTS.matcher(read(MAIN.resolve(name))).find()).toList();
            assertThat(others).as("files that can read an amount; see BR-134-2 before adding one").isEmpty();
        }
    }

    @Test
    void theDraftsCostIsNeverPutInAPrompt() {
        for (String file : List.of("PlanDraftCheckService", "PlanAssistantService", "AiPlanService", "PlanAddPreview", "PlanGapService")) {
            assertThat(read(MAIN.resolve("service/ai/" + file + ".java"))).as(file).doesNotContain("estimatedCost");
        }
    }

    private static String read(Path file) {
        try {
            return Files.readString(file);
        } catch (IOException exception) {
            throw new java.io.UncheckedIOException(exception);
        }
    }
}
