package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.Currency;
import com.visionmapping.entity.enums.SituationEffect;
import com.visionmapping.entity.enums.SituationEntryKind;
import com.visionmapping.entity.enums.SituationFieldType;
import com.visionmapping.entity.enums.SituationPart;
import com.visionmapping.entity.enums.SituationSource;
import com.visionmapping.util.Copies;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** V134 (FR-134-01): My situation, for its owner. {@code checkDue} asks "Is this still right?" (FR-134-07). */
public record CurrentSituationResponse(
        boolean started,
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
        List<SituationPart> noAiParts,
        List<SituationPart> privateParts,
        Instant checkedAt,
        boolean checkDue
) {
    public CurrentSituationResponse {
        entries = Copies.list(entries);
        fields = Copies.list(fields);
        noAiParts = Copies.list(noAiParts);
        privateParts = Copies.list(privateParts);
    }

    public record Entry(Long id, SituationEntryKind kind, String title, String details, LocalDate startDate, LocalDate endDate,
                        String evidence, SituationSource source, Long partnerId, Long helperId) {
    }

    public record Field(Long id, String name, SituationFieldType type, String value, Currency currency, SituationEffect effect,
                        boolean noAi, boolean keepPrivate) {
    }
}
