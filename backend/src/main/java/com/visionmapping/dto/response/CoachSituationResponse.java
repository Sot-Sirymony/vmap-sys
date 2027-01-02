package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.Relevance;
import com.visionmapping.entity.enums.SituationEntryKind;
import com.visionmapping.entity.enums.SituationFieldType;
import com.visionmapping.entity.enums.SituationLevel;
import com.visionmapping.entity.enums.StrengthKind;
import com.visionmapping.util.Copies;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/**
 * V134 (FR-134-34, FR-134-35): what a coach reads of a person's situation, and what the person sees before sharing it: the same
 * record, so the two cannot differ. It has no place for a file, an amount, a money warning or a private part, and does not say
 * that something was left out.
 */
public record CoachSituationResponse(
        String roleTitle,
        String organisation,
        LocalDate roleSince,
        String duties,
        String background,
        String tools,
        String limits,
        BigDecimal hoursPerWeek,
        List<Entry> entries,
        List<Field> fields,
        List<DreamItems> dreams,
        Instant checkedAt
) {
    public CoachSituationResponse {
        entries = Copies.list(entries);
        fields = Copies.list(fields);
        dreams = Copies.list(dreams);
    }

    public record Entry(Long id, SituationEntryKind kind, String title, String details, LocalDate startDate, LocalDate endDate) {
    }

    /** Never of the type MONEY. */
    public record Field(Long id, String name, SituationFieldType type, String value) {
    }

    /** The assessed strengths and gaps of one dream (D-134-4, the exception to BR-64). */
    public record DreamItems(Long dreamId, String title, List<Item> items) {
        public DreamItems {
            items = Copies.list(items);
        }
    }

    /** {@code covered} says that something helps with a gap, not what. */
    public record Item(Long id, StrengthKind kind, String description, String evidence, Relevance relevance, SituationLevel level,
                       boolean topGap, boolean covered, String nextAction, LocalDate nextActionDue) {
    }
}
