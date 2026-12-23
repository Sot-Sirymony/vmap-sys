package com.visionmapping.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;

/**
 * V31 v1 step 3 (DC-FR-48): how often to review one dream. Empty weeklyDay or monthlyDay means none of that kind.
 * V76 (FR-76-39): monthlyDay 31 means the last day of the month; 29 and 30 are refused.
 */
public record ReviewRhythmRequest(
        boolean daily,
        @Pattern(regexp = "^(|MON|TUE|WED|THU|FRI|SAT|SUN)$") String weeklyDay,
        @Min(1) @Max(31) Integer monthlyDay,
        boolean quarterly) {
}
