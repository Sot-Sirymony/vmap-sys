package com.visionmapping.service.ai;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

import com.visionmapping.dto.request.PlanDraftContent;
import com.visionmapping.dto.request.PlanDraftContent.DraftGoal;
import com.visionmapping.dto.request.PlanDraftContent.DraftStep;
import com.visionmapping.dto.request.PlanDraftContent.DraftTask;
import com.visionmapping.dto.response.AiPlanResponses.DraftIssue;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.enums.ObstacleType;
import com.visionmapping.entity.enums.Priority;
import com.visionmapping.entity.enums.WorkStatus;
import com.visionmapping.repository.VisionStepRepository;
import com.visionmapping.service.support.EntityLookup;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

/** V31 (BRD 31 section 5): the rule catalogue on new items, without the database. */
class PlanRuleServiceTest {

    private static final LocalDate TODAY = LocalDate.of(2027, 1, 10);

    private final PlanRuleService service = new PlanRuleService(mock(EntityLookup.class), mock(VisionStepRepository.class));
    private final AppUser user = AppUser.builder().id(1L).build();

    @Test
    void anIncompleteDreamWarnsOncePerMissingPart() {
        PlanRuleService.Report report = service.evaluate(user, Dream.builder().id(5L).title("Own a home").build(),
                new PlanDraftContent(List.of(), null, null, null, false, null, null, false, null), TODAY);
        assertThat(kinds(report)).containsExactly("DREAM_NO_WHY", "DREAM_NO_SUCCESS", "DREAM_NO_DATE", "DREAM_NO_PRIORITY", "INNER_SKIPPED");
        assertThat(report.mustFails()).isZero();
        assertThat(report.firstMust()).isNull();
        assertThat(report.shouldRules()).containsExactly("R-02", "R-05");
        assertThat(report.stats()).containsOnlyKeys(PlanRuleService.RULES);
    }

    @Test
    void aVagueDreamWarnsWithTheSameChecksAsYourDream() {
        Dream dream = Dream.builder().id(5L).title("Get fit").whyImportant("yes").successDefinition("Be fit")
                .targetDate(TODAY.minusMonths(1)).priority(Priority.HIGH).build();
        PlanRuleService.Report report = service.evaluate(user, dream,
                new PlanDraftContent(List.of(), null, null, null, false, "READY", null, false, null), TODAY);
        // V56 (FR-56-04): Should only, with the hint as the fix.
        assertThat(kinds(report)).containsExactly("DREAM_VAGUE_TITLE", "DREAM_SHORT_WHY", "DREAM_SUCCESS_NOT_MEASURABLE",
                "DREAM_DATE_PASSED");
        assertThat(report.mustFails()).isZero();
        assertThat(report.issues()).allMatch(issue -> PlanRuleService.SHOULD.equals(issue.level()) && "R-02".equals(issue.rule()));
        assertThat(report.issues().get(2).fix()).isEqualTo("Say how you will know you have done it. A number or a clear test helps.");
    }

    @Test
    void blankAndPastItemsFailTheirRules() {
        DraftTask task = new DraftTask(null, " ", " ", null, null, null, null, false, false, null, null);
        DraftTask pastTask = new DraftTask("t2", "Old task", "Me", TODAY.minusDays(1), Priority.LOW, null, null, false, false,
                WorkStatus.IN_PROGRESS, null);
        DraftStep first = step("s1", "Earlier", TODAY.plusDays(20), null, List.of());
        DraftStep undated = new DraftStep("s2", null, "", null, "", null, Priority.LOW, false, null, null, false, false,
                List.of(task), null, null, null);
        DraftStep waiting = step("s3", "Later", TODAY.plusDays(5), "s1", List.of(pastTask));
        DraftStep past = step("s4", "Past", TODAY.minusDays(2), null, List.of());
        DraftGoal goal = new DraftGoal("g1", null, " ", null, "Done when saved", null, Priority.HIGH, false, null, false, false,
                List.of(first, undated, waiting, past), false);
        DraftGoal pastGoal = new DraftGoal("g2", null, "Old goal", null, "Done", TODAY.minusDays(3), Priority.HIGH, false, null,
                false, false, List.of(step("s5", "One", TODAY.plusDays(1), null, List.of())), false);

        PlanRuleService.Report report = service.evaluate(user, dream(null), new PlanDraftContent(List.of(goal, pastGoal), null, null, null, false, null, null, false, null), TODAY);

        assertThat(kinds(report)).contains("MISSING_TITLE", "GOAL_NO_DATE", "MISSING_OWNER", "MISSING_DATE", "BEFORE_WAITED_STEP",
                "PAST_DATE", "TASK_NO_PRIORITY");
        DraftIssue noDate = find(report, "GOAL_NO_DATE");
        assertThat(noDate.fixAction()).isEqualTo("GO_TO_GOALS");
        assertThat(noDate.fixValue()).isNull();
        DraftIssue taskDate = report.issues().stream()
                .filter(issue -> "MISSING_DATE".equals(issue.kind()) && "TASK".equals(issue.itemType())).findFirst().orElseThrow();
        assertThat(taskDate.fixAction()).isNull();
        assertThat(report.issues().stream().filter(issue -> "PAST_DATE".equals(issue.kind())).map(DraftIssue::itemType))
                .contains("GOAL", "STEP", "TASK");
        assertThat(report.firstMust()).isNotNull();
        assertThat(report.stats().get("R-04").must()).isPositive();
    }

    @Test
    void gapsOutsideKnowledgeSkillAndMoneyNeedNoHelper() {
        DraftStep time = new DraftStep("s1", null, "Write", null, "Me", TODAY.plusDays(3), Priority.LOW, false, "No free evenings",
                null, false, false, List.of(), null, null, "TIME");
        DraftGoal goal = new DraftGoal("g1", null, "Write the note", null, "Draft done", TODAY.plusDays(30), Priority.HIGH, false,
                null, false, false, List.of(time), true);
        PlanRuleService.Report report = service.evaluate(user, dream(TODAY.plusMonths(3)),
                new PlanDraftContent(List.of(goal), null, null, null, false, null, null, false, null), TODAY);
        assertThat(kinds(report)).doesNotContain("GAP_NO_HELPER", "GAP_NO_KIND", "MISSING_RESOURCE");
        assertThat(report.mustFails()).isZero();
    }

    /** V31 v1 step 2 (DC-FR-22, DC-FR-42): the inner blockers stage, and a second fix that moves a new parent later. */
    @Test
    void innerBlockersAndMovingAParentLater() {
        DraftTask late = new DraftTask("t1", "Reference table", "Me", TODAY.plusDays(25), Priority.LOW, null, null, false, false, null, null);
        DraftStep newStep = step("s1", "Search literature", TODAY.plusDays(20), null, List.of(late));
        DraftStep lateStep = step("s2", "Write up", TODAY.plusDays(70), null, List.of());
        DraftGoal goal = new DraftGoal("g1", null, "Prepare a note", null, "Draft done", TODAY.plusDays(60), Priority.HIGH, false, null,
                false, false, List.of(newStep, lateStep), true);
        Dream fixed = Dream.builder().id(5L).title("Researcher").whyImportant("Impact").successDefinition("Accepted").priority(Priority.HIGH)
                .targetDate(TODAY.plusDays(50)).scheduleMode(com.visionmapping.entity.enums.ScheduleMode.TOP_DOWN_FIXED).build();

        PlanRuleService.Report skipped = service.evaluate(user, fixed,
                new PlanDraftContent(List.of(goal), null, null, null, false, "SKIPPED", null, false, null), TODAY);
        DraftIssue taskConflict = find(skipped, "TASK_AFTER_STEP");
        assertThat(taskConflict.altFixAction()).isEqualTo("MOVE_PARENT_DATE");
        assertThat(taskConflict.altFixValue()).isEqualTo(TODAY.plusDays(25).toString());
        assertThat(find(skipped, "AFTER_GOAL_DATE").altFixValue()).isEqualTo(TODAY.plusDays(70).toString());
        // A fixed dream deadline offers no "move the dream later".
        assertThat(find(skipped, "GOAL_AFTER_DREAM").altFixAction()).isNull();
        assertThat(find(skipped, "INNER_SKIPPED").problem()).isEqualTo("You skipped looking at what might hold you back inside.");

        PlanRuleService.Report ready = service.evaluate(user, dream(TODAY.plusDays(50)),
                new PlanDraftContent(List.of(goal), null, null, null, false, "READY", null, false, null), TODAY);
        assertThat(kinds(ready)).doesNotContain("INNER_SKIPPED");
        assertThat(find(ready, "GOAL_AFTER_DREAM").altFixAction()).isEqualTo("MOVE_DREAM_DATE");
    }

    @Test
    void approvingASuggestedStepOrTaskConfirmsItForR07() {
        DraftTask suggestedTask = new DraftTask("t1", "Search PubMed", "Me", TODAY.plusDays(5), Priority.MEDIUM, null, 7L, false, false,
                null, null);
        DraftStep suggested = new DraftStep("s1", null, "Search literature", null, "Me", TODAY.plusDays(10), Priority.MEDIUM, true,
                "Laptop", 7L, false, false, List.of(suggestedTask), null, null, null);
        DraftGoal goal = new DraftGoal("g1", null, "Write the note", null, "Draft done", TODAY.plusDays(30), Priority.HIGH, false,
                null, false, false, List.of(suggested), true);
        PlanRuleService.Report unchanged = service.evaluate(user, dream(TODAY.plusDays(50)),
                new PlanDraftContent(List.of(goal), null, null, null, false, "READY", null, false, null), TODAY);
        assertThat(find(unchanged, "AI_UNCHANGED").problem()).startsWith("2 suggested");

        // V53 (FR-53-08): Approve confirms the step and task as they are, like an edit.
        DraftTask approvedTask = new DraftTask("t1", "Search PubMed", "Me", TODAY.plusDays(5), Priority.MEDIUM, null, 7L, false, false,
                null, null, true);
        DraftStep approved = new DraftStep("s1", null, "Search literature", null, "Me", TODAY.plusDays(10), Priority.MEDIUM, true,
                "Laptop", 7L, false, false, List.of(approvedTask), null, null, null, true);
        DraftGoal approvedGoal = new DraftGoal("g1", null, "Write the note", null, "Draft done", TODAY.plusDays(30), Priority.HIGH,
                false, null, false, false, List.of(approved), true);
        PlanRuleService.Report confirmed = service.evaluate(user, dream(TODAY.plusDays(50)),
                new PlanDraftContent(List.of(approvedGoal), null, null, null, false, "READY", null, false, null), TODAY);
        assertThat(kinds(confirmed)).doesNotContain("AI_UNCHANGED");
    }

    /** V76 (FR-76-03): steps that wait for each other are named; a step outside the loop is not. */
    @Test
    void stepsWaitingForEachOtherAreNamed() {
        DraftStep first = step("s1", "Write", TODAY.plusDays(10), "s2", List.of());
        DraftStep second = step("s2", "Review", TODAY.plusDays(10), "s1", List.of());
        DraftStep outside = step("s3", "Send", TODAY.plusDays(12), "s2", List.of());
        DraftGoal goal = new DraftGoal("g1", null, "Write the note", null, "Draft done", TODAY.plusDays(30), Priority.HIGH, false,
                null, false, false, List.of(first, second, outside), true);
        PlanRuleService.Report report = service.evaluate(user, dream(TODAY.plusDays(50)),
                new PlanDraftContent(List.of(goal), null, null, null, false, "READY", null, false, null), TODAY);
        assertThat(report.issues()).filteredOn(issue -> "WAITS_IN_LOOP".equals(issue.kind())).extracting(DraftIssue::itemKey)
                .containsExactly("s1", "s2");
        assertThat(PlanRuleService.savedStepId("saved:12")).contains(12L);
        assertThat(PlanRuleService.savedStepId("s12")).isEmpty();
        assertThat(PlanRuleService.savedStepId(null)).isEmpty();
    }

    /** V76 (FR-76-25): a task that can't start yet needs a note, and a missing helper is advice. */
    @Test
    void aTaskThatCannotStartYetIsReadAsBlocked() {
        PlanDraftContent.DraftGapHelper aunt = new PlanDraftContent.DraftGapHelper("h1", 4L, null, null, "Aunt Mary", null, null, null, false);
        List<DraftTask> tasks = List.of(waiting("t1", gap("a key", ObstacleType.PARTNER, List.of(aunt), null, false)),
                waiting("t2", gap("a key", ObstacleType.PARTNER, List.of(), null, false)),
                waiting("t3", gap(" ", ObstacleType.PARTNER, List.of(aunt), null, false)));
        DraftStep step = new DraftStep("s1", null, "Book", null, "Me", TODAY.plusDays(10), Priority.MEDIUM, true, null, null, false, false,
                tasks, null, null, null, false);
        DraftGoal goal = new DraftGoal("g1", null, "Write the note", null, "Draft done", TODAY.plusDays(30), Priority.HIGH, false,
                null, false, false, List.of(step), true);
        PlanRuleService.Report report = service.evaluate(user, dream(TODAY.plusDays(50)),
                new PlanDraftContent(List.of(goal), null, null, null, false, "READY", null, false, null), TODAY);
        assertThat(report.issues()).filteredOn(issue -> "GAP_NO_HELPER".equals(issue.kind()))
                .singleElement().satisfies(issue -> {
                    assertThat(issue.itemKey()).isEqualTo("t2");
                    assertThat(issue.level()).isEqualTo("INFO");
                });
        assertThat(report.issues()).filteredOn(issue -> "BLOCKED_NO_REASON".equals(issue.kind()))
                .extracting(DraftIssue::itemKey).containsExactly("t3");
    }

    private static DraftTask waiting(String key, PlanDraftContent.DraftGap gap) {
        return new DraftTask(key, "Book " + key, "Me", TODAY.plusDays(5), Priority.MEDIUM, null, null, false, false, null, null, false,
                null, gap, false, false);
    }

    /** V76 (FR-76-15): R-06 reads the gaps; no helper yet is advice; a suggested gap counts only once approved. */
    @Test
    void gapsAreCheckedAndNeverFailForAMissingHelper() {
        PlanDraftContent.DraftGapHelper aunt = new PlanDraftContent.DraftGapHelper("h1", 4L, null, null, "Aunt Mary", null, null, null, false);
        DraftStep noHelper = withGaps("s1", null, gap("a laptop", ObstacleType.MONEY, List.of(), null, false));
        DraftStep helped = withGaps("s2", null, gap("a laptop", ObstacleType.MONEY, List.of(aunt), null, false));
        DraftStep noKind = withGaps("s3", null, gap(" ", null, List.of(), null, false));
        DraftStep suggested = withGaps("s4", "MISSING", gap("a mentor", ObstacleType.PARTNER, List.of(), 9L, false));
        DraftStep ready = withGaps("s5", "YES");
        DraftStep approved = withGaps("s6", "MISSING", gap("time", ObstacleType.TIME, List.of(), 9L, true));
        DraftGoal goal = new DraftGoal("g1", null, "Write the note", null, "Draft done", TODAY.plusDays(30), Priority.HIGH, false,
                null, false, false, List.of(noHelper, helped, noKind, suggested, ready, approved), true);
        PlanRuleService.Report report = service.evaluate(user, dream(TODAY.plusDays(50)),
                new PlanDraftContent(List.of(goal), null, null, null, false, "READY", null, false, null), TODAY);
        assertThat(report.issues()).filteredOn(issue -> !"R-02".equals(issue.rule()))
                .extracting(issue -> issue.itemKey() + " " + issue.kind() + " " + issue.level())
                .containsExactly("s1 GAP_NO_HELPER INFO", "s3 GAP_NO_NOTE MUST", "s3 GAP_NO_KIND SHOULD", "s4 MISSING_RESOURCE INFO",
                        "s6 GAP_NO_HELPER INFO");
    }

    /** V76 (FR-76-51, D-76-9): a new helper or a risk without a name is a MUST on the server too; a gap's note is under R-03. */
    @Test
    void helpersAndRisksWithoutANameAreMustFails() {
        PlanDraftContent.DraftGapHelper unnamed = new PlanDraftContent.DraftGapHelper("h1", null, null, null, " ", null, null, null, false);
        DraftStep step = withGaps("s1", "MISSING", gap("a laptop", ObstacleType.MONEY, List.of(unnamed), null, false),
                gap(" ", ObstacleType.MONEY, List.of(unnamed), null, false));
        DraftGoal goal = new DraftGoal("g1", null, "Write the note", null, "Draft done", TODAY.plusDays(30), Priority.HIGH, false,
                null, false, false, List.of(step), true);
        PlanDraftContent.DraftRisk risk = new PlanDraftContent.DraftRisk("r1", "", null, null, null, null, "s1", null, false, null, false);
        PlanDraftContent.DraftHelper helper = new PlanDraftContent.DraftHelper("w1", "", null, " ", null, null, null, null, false);
        PlanRuleService.Report report = service.evaluate(user, dream(TODAY.plusDays(50)),
                new PlanDraftContent(List.of(goal), null, List.of(helper), List.of(risk), false, "READY", null, false, null), TODAY);
        assertThat(report.issues()).filteredOn(issue -> "MUST".equals(issue.level()))
                .extracting(issue -> issue.rule() + " " + issue.kind() + " " + issue.itemKey())
                .containsExactly("R-03 GAP_NO_NOTE s1", "R-06 HELPER_NO_NAME s1", "R-03 RISK_NO_TITLE r1", "R-06 HELPER_NO_NAME w1");
    }

    private static PlanDraftContent.DraftGap gap(String note, ObstacleType kind, List<PlanDraftContent.DraftGapHelper> helpers,
                                                 Long requestId, boolean approved) {
        return new PlanDraftContent.DraftGap("p-" + note, kind, note, false, helpers, null, null, null, false, requestId, false, approved);
    }

    private static DraftStep withGaps(String key, String answer, PlanDraftContent.DraftGap... gaps) {
        return new DraftStep(key, null, "Step " + key, null, "Me", TODAY.plusDays(10), Priority.MEDIUM, false, null, null, false, false,
                List.of(), null, null, null, false, null, answer, List.of(gaps));
    }

    private static DraftStep step(String key, String title, LocalDate date, String after, List<DraftTask> tasks) {
        return new DraftStep(key, null, title, null, "Me", date, Priority.MEDIUM, false, "Laptop", null, false, false, tasks, null,
                after, null);
    }

    private static Dream dream(LocalDate date) {
        return Dream.builder().id(5L).title("Become a researcher").whyImportant("Impact").successDefinition("Accepted")
                .priority(Priority.HIGH).targetDate(date).build();
    }

    private static List<String> kinds(PlanRuleService.Report report) {
        return report.issues().stream().map(DraftIssue::kind).toList();
    }

    private static DraftIssue find(PlanRuleService.Report report, String kind) {
        return report.issues().stream().filter(issue -> kind.equals(issue.kind())).findFirst().orElseThrow();
    }
}
