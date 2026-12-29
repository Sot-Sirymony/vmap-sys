package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.Currency;
import com.visionmapping.entity.enums.EarlyWarningKind;
import com.visionmapping.util.Copies;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * V134 (6.5): one early warning. on is the first day of the short month, the Monday of the first full week, or the day the
 * situation was last checked. count is how many weeks, steps, gaps or obstacles it is about.
 */
public record EarlyWarningResponse(EarlyWarningKind kind, String figures, boolean hidden, @Nullable LocalDate on,
                                   @Nullable BigDecimal amount, @Nullable Currency currency, int count, List<Item> items) {

    public EarlyWarningResponse {
        items = Copies.list(items);
    }

    /** A step, gap or obstacle. fitsFrom: the first month in which this step's cost would no longer leave the money short. */
    public record Item(Long id, String title, @Nullable BigDecimal cost, @Nullable LocalDate date, @Nullable LocalDate fitsFrom) {
    }
}
