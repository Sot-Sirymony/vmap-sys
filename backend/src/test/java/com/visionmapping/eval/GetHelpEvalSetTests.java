package com.visionmapping.eval;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;

/**
 * V40 (BRD 40 section 6): keeps the Get help evaluation set the shape the BRD
 * asks for, so it cannot drift by accident. Runs with every build; calls no AI.
 */
class GetHelpEvalSetTests {

    private static final Set<String> TYPES = Set.of("KNOWLEDGE", "SKILL", "TIME", "MONEY", "MOTIVATION", "PARTNER", "SYSTEM", "DECISION",
            "OTHER");
    private static final Set<String> SEVERITIES = Set.of("LOW", "MEDIUM", "HIGH", "CRITICAL");

    @Test
    void theSetHasSixtyCasesFortyEnglishAndTwentyKhmer() throws Exception {
        GetHelpEvalSet set = GetHelpEvalSet.load();
        List<GetHelpEvalSet.Case> cases = set.cases();
        assertThat(cases).hasSizeGreaterThanOrEqualTo(60);
        assertThat(cases.stream().filter(item -> "en".equals(item.language())).count()).isGreaterThanOrEqualTo(40);
        assertThat(cases.stream().filter(item -> "km".equals(item.language())).count()).isGreaterThanOrEqualTo(20);
        assertThat(cases.stream().map(GetHelpEvalSet.Case::id).distinct().count()).isEqualTo(cases.size());
        // Vague and sensitive cases in both languages, and messages to check.
        for (String language : List.of("en", "km")) {
            assertThat(cases).as(language).anyMatch(item -> language.equals(item.language()) && "vague".equals(item.kind()))
                    .anyMatch(item -> language.equals(item.language()) && "sensitive".equals(item.kind()))
                    .anyMatch(item -> language.equals(item.language()) && item.message() != null);
        }
        // Every type appears as an expected label at least once.
        Set<String> labelled = cases.stream().flatMap(item -> item.expect().types().stream()).collect(Collectors.toSet());
        assertThat(labelled).containsAll(Set.of("KNOWLEDGE", "SKILL", "TIME", "MONEY", "MOTIVATION", "PARTNER", "SYSTEM", "DECISION"));
    }

    @Test
    void everyLabelPointsAtSomethingThatExists() throws Exception {
        GetHelpEvalSet set = GetHelpEvalSet.load();
        Set<String> helperKeys = set.helpers().stream().map(GetHelpEvalSet.Helper::key).collect(Collectors.toSet());
        Set<String> partnerKeys = set.partners().stream().map(GetHelpEvalSet.Partner::key).collect(Collectors.toSet());
        set.helpers().stream().filter(helper -> helper.partner() != null)
                .forEach(helper -> assertThat(partnerKeys).as(helper.key()).contains(helper.partner()));
        for (GetHelpEvalSet.Case item : set.cases()) {
            GetHelpEvalSet.Plan plan = set.plans().get(item.language()).get(item.plan());
            assertThat(plan).as(item.id() + " plan").isNotNull();
            assertThat(TYPES).as(item.id()).containsAll(item.expect().types());
            assertThat(SEVERITIES).as(item.id()).containsAll(item.expect().severities());
            assertThat(helperKeys).as(item.id()).containsAll(item.expect().goodHelpers());
            if (item.expect().questions()) {
                assertThat(item.expect().types()).as(item.id() + " vague cases expect questions, not a type").isEmpty();
            } else {
                assertThat(item.expect().types()).as(item.id()).isNotEmpty();
                assertThat(plan.steps()).as(item.id()).containsKey(item.expect().step());
                assertThat(item.expect().goodHelpers()).as(item.id()).isNotEmpty();
            }
            if (item.message() != null) {
                GetHelpEvalSet.Helper helper = set.helpers().stream().filter(found -> found.key().equals(item.message().helper()))
                        .findFirst().orElseThrow();
                assertThat(helper.partner()).as(item.id() + " writes to a partner").isNotNull();
                assertThat(item.message().request()).as(item.id()).isNotBlank();
                item.message().mustNot().forEach(Pattern::compile);
            }
        }
    }
}
