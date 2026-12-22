package com.visionmapping.service.ai;

import static org.assertj.core.api.Assertions.assertThat;

import com.visionmapping.dto.response.StreamlineResponses;
import com.visionmapping.entity.enums.BeliefBasis;
import com.visionmapping.entity.enums.LimitSource;
import com.visionmapping.entity.enums.StreamlineStageState;
import com.visionmapping.entity.enums.StreamlineStatus;
import com.visionmapping.entity.enums.WorkStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

/** V82 (FR-82-28 to FR-82-30, NFR-82-08): AI help for Boil it down. */
class StreamlineGroundAiTest {

    @Test
    void nfr82_08_namesTypedInALimitNeverReachTheAi() {
        StreamlineResponses.Review review = review(StreamlineStageState.PENDING);
        String records = StreamlineAiService.records(review, true);
        assertThat(records).contains("Boil it down so far", "Real goal: Get the keys before a person retires", "INHERITED", "a limit")
                .doesNotContainIgnoringCase("Vanna").doesNotContain("Dara Sok");
        assertThat(StreamlineAiService.records(review, false)).doesNotContain("Boil it down so far");
    }

    @Test
    void beliefsAndPartsAreCheckedAndNeverPresentedAsFacts() {
        StreamlineResponses.Review review = review(StreamlineStageState.PENDING);
        List<StreamlineAiService.SuggestionDraft> drafts = new ArrayList<>();
        drafts.add(draft("BELIEF", "T-001", "The bank wants three meetings"));
        drafts.add(draft("BELIEF", "", "Vanna must sign the form"));
        drafts.add(draft("BELIEF", "", "the agent decides the date"));      // already listed: left out
        drafts.add(draft("PART", "T-001", "Survey fee"));
        drafts.add(draft("PART", "", "fees"));                             // already listed: left out
        drafts.add(draft("DELETE", "T-001", "Not a Boil it down action"));
        drafts.add(draft("BELIEF", "T-099", "A belief on an unknown item"));
        for (int index = 0; index < 10; index++) {
            drafts.add(draft("PART", "", "Part " + index));
        }
        List<StreamlineAiService.Suggestion> cards = StreamlineAiService.check(review, 0, new StreamlineAiService.SuggestionDrafts(drafts));
        List<StreamlineAiService.Suggestion> beliefs = cards.stream().filter(card -> card.action().equals("BELIEF")).toList();
        List<StreamlineAiService.Suggestion> parts = cards.stream().filter(card -> card.action().equals("PART")).toList();
        assertThat(beliefs).extracting(StreamlineAiService.Suggestion::detail)
                .containsExactly("The bank wants three meetings", "a person must sign the form", "A belief on an unknown item");
        assertThat(beliefs.get(0).itemId()).isEqualTo(1L);
        assertThat(beliefs.get(2).itemId()).isNull();
        assertThat(parts).hasSize(8);
        assertThat(parts.get(0).detail()).isEqualTo("Survey fee");
        assertThat(parts.get(0).itemId()).isNull();
    }

    @Test
    void aSavedCardGoesOnceTheSameBeliefOrPartIsAdded() {
        StreamlineResponses.Review review = review(StreamlineStageState.PENDING);
        StreamlineAiService.Suggestion card = new StreamlineAiService.Suggestion(null, null, null, "BELIEF", "The agent decides the date",
                "", null, null, null, null, null, null, null, null, null);
        assertThat(StreamlineSuggestionStore.stillOpen(review, card)).isFalse();
        StreamlineAiService.Suggestion fresh = new StreamlineAiService.Suggestion(null, null, null, "PART", "Legal", "",
                null, null, null, null, null, null, null, null, null);
        assertThat(StreamlineSuggestionStore.stillOpen(review, fresh)).isTrue();
    }

    @Test
    void draftAllStartsWithBoilItDownOnlyWhileItIsToDo() {
        assertThat(StreamlineAiService.stagesToDraft(review(StreamlineStageState.PENDING))).startsWith(0);
        assertThat(StreamlineAiService.stagesToDraft(review(StreamlineStageState.DONE))).doesNotContain(0);
    }

    private static StreamlineAiService.SuggestionDraft draft(String action, String code, String detail) {
        return new StreamlineAiService.SuggestionDraft(code, action, detail, "reason", "", "", "", "", "", "", "", "", "");
    }

    private static StreamlineResponses.Review review(StreamlineStageState state) {
        List<StreamlineResponses.Item> items = List.of(item(1L, "T-001", "Dara Sok"), item(2L, "T-002", null));
        StreamlineResponses.Ground ground = new StreamlineResponses.Ground(state, null, "Get the keys before Vanna retires", null, null,
                List.of(new StreamlineResponses.Belief(1L, "The agent decides the date", BeliefBasis.INHERITED, true, LimitSource.PERSON,
                                "Vanna", false, null, null)),
                List.of(new StreamlineResponses.Part(1L, "Fees", BigDecimal.TEN)), List.of(), BigDecimal.TEN, null, null, List.of());
        List<StreamlineResponses.Stage> stages = new ArrayList<>();
        return new StreamlineResponses.Review(9L, "SR-001", "STEP", 5L, 6L, "S-001", "Get a mortgage", StreamlineStatus.OPEN, 1,
                stages, null, null, null, BigDecimal.ZERO, BigDecimal.ZERO, Instant.now(), null, items, null, null, true, false, ground);
    }

    private static StreamlineResponses.Item item(Long id, String code, String owner) {
        return new StreamlineResponses.Item(id, "TASK", null, 60L + id, 50L, code, "Title " + code, WorkStatus.NOT_STARTED, false,
                null, owner, null, null, null, null, null, null, null, false, null, List.of(), null, null, false, null, null, null,
                null, null, false, null, null, null, false, false);
    }
}
