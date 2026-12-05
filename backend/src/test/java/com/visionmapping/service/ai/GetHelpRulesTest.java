package com.visionmapping.service.ai;

import static org.assertj.core.api.Assertions.assertThat;

import com.visionmapping.dto.response.GetHelpResponses.RuleResult;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

/** V40 (BRD 40 section 4): the Get help accuracy rules, without Spring or AI. */
class GetHelpRulesTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 5);

    @Test
    void factsAreOnlyNamesNumbersAndLinksFromTheRecords() {
        GetHelpRules.Facts facts = GetHelpRules.Facts.of("Partner: Dr Lina Sok, role statistician. Task due 2026-12-08. "
                + "What the participant wants: 30 minutes to review my SPSS output. Link: https://example.org/guide");
        String good = "Dear Lina,\nI am stuck on my SPSS output. Could you give me 30 minutes before 8 December? "
                + "The guide at https://example.org/guide helped. Thank you, Sokha";
        assertThat(GetHelpRules.unknownFacts(good, facts)).containsExactly("Sokha");
        String invented = "Dear Lina, Professor Kim said you could review 45 pages by Friday. See https://made.up/x.";
        assertThat(GetHelpRules.unknownFacts(invented, facts)).containsExactly("https://made.up/x", "45", "Professor", "Kim");
        // A capitalised word that starts a sentence or line is not taken for a name.
        assertThat(GetHelpRules.unknownFacts("Could you help? Thanks for reading.\nWould Monday work?", facts)).isEmpty();
        // Khmer digits count as the same numbers.
        assertThat(GetHelpRules.unknownFacts("៣០ នាទី", facts)).isEmpty();
        assertThat(GetHelpRules.facts(List.of("45"), "body").passed()).isFalse();
        assertThat(GetHelpRules.facts(List.of(), "body").passed()).isTrue();
    }

    @Test
    void aRequestIsOneSizedAsk() {
        assertThat(GetHelpRules.request("").get(0).level()).isEqualTo(GetHelpRules.MUST);
        assertThat(GetHelpRules.request("  ")).extracting(RuleResult::passed).containsExactly(false);
        assertThat(GetHelpRules.request("30 minutes to review my survey questions")).allMatch(RuleResult::passed);
        List<RuleResult> two = GetHelpRules.request("review my methods section and introduce me to a statistician");
        assertThat(two).anyMatch(result -> !result.passed() && result.message().contains("more than one thing"));
        List<RuleResult> unsized = GetHelpRules.request("help me with statistics");
        assertThat(unsized).anyMatch(result -> !result.passed() && result.message().contains("how much help"));
        assertThat(unsized).allMatch(result -> GetHelpRules.SHOULD.equals(result.level()));
    }

    @Test
    void benefitToneLengthGreetingAndContact() {
        assertThat(GetHelpRules.benefitAndOutcome("You may enjoy it", "I can finish the chapter").passed()).isTrue();
        assertThat(GetHelpRules.benefitAndOutcome("", "I can finish").passed()).isFalse();

        String polite = "Dear Lina, " + "word ".repeat(70) + "Best, Sokha";
        assertThat(GetHelpRules.tone(polite, "body")).allMatch(RuleResult::passed);
        assertThat(GetHelpRules.tone("Dear Lina, I need this ASAP. It is urgent.", "body"))
                .anyMatch(result -> !result.passed() && result.params().get("words").contains("urgent"))
                .anyMatch(result -> !result.passed() && result.message().contains("very short"));
        assertThat(GetHelpRules.tone("word ".repeat(200), "body")).anyMatch(result -> result.message().contains("long"));
        // "mustard" is not "must".
        assertThat(GetHelpRules.tone("I like mustard", "followUpNote")).allMatch(RuleResult::passed);
        assertThat(GetHelpRules.tone("សូមជួយជាបន្ទាន់", "followUpNote")).anyMatch(result -> !result.passed());

        assertThat(GetHelpRules.greetingAndContact("Dear Lina, ...", "Lina Sok")).allMatch(RuleResult::passed);
        assertThat(GetHelpRules.greetingAndContact("Dear Lina, ...", "Dr Lina")).allMatch(RuleResult::passed);
        assertThat(GetHelpRules.greetingAndContact("Dear Dr, ...", "Dr Lina")).anyMatch(result -> !result.passed());
        assertThat(GetHelpRules.greetingAndContact("Hello, ...", "Lina Sok")).anyMatch(result -> !result.passed()
                && result.message().contains("Greet"));
        assertThat(GetHelpRules.greetingAndContact("Dear Lina, mail me at me@example.com", "Lina")).anyMatch(result -> !result.passed());
        assertThat(GetHelpRules.greetingAndContact("Dear Lina, call +855 12 345 678", "Lina")).anyMatch(result -> !result.passed());
        assertThat(GetHelpRules.mustFails(GetHelpRules.greetingAndContact("Hello", "Lina"))).isTrue();
    }

    @Test
    void datesStayBetweenTodayAndTheDatesTheyProtect() {
        LocalDate dream = TODAY.plusMonths(6);
        assertThat(GetHelpRules.dateInRange(TODAY.plusDays(3), TODAY, dream, "followUpDate").passed()).isTrue();
        assertThat(GetHelpRules.dateInRange(TODAY.minusDays(1), TODAY, dream, "followUpDate").passed()).isFalse();
        assertThat(GetHelpRules.dateInRange(dream.plusDays(1), TODAY, dream, "followUpDate").params()).containsKey("date");
        assertThat(GetHelpRules.dateInRange(null, TODAY, dream, "followUpDate").passed()).isFalse();
        assertThat(GetHelpRules.notAfter(TODAY.plusDays(9), TODAY.plusDays(7), "followUpDate").passed()).isFalse();
        assertThat(GetHelpRules.notAfter(TODAY.plusDays(5), TODAY.plusDays(7), "followUpDate").passed()).isTrue();
        assertThat(GetHelpRules.notAfter(TODAY.plusDays(5), null, "followUpDate").passed()).isTrue();
    }
}
