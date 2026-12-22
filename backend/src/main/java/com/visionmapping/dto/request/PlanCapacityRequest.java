package com.visionmapping.dto.request;

import com.visionmapping.util.Copies;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

/**
 * V11 (PB-FR-16): the hours a week the participant has for plan work; null forgets it.
 * V76 (FR-76-34): the days they work on their plans, MON to SUN; left out means no change.
 */
public record PlanCapacityRequest(
        @DecimalMin("0.5") @DecimalMax("100.0") BigDecimal hoursPerWeek,
        @Size(min = 1, max = 7) List<@NotNull @Pattern(regexp = "MON|TUE|WED|THU|FRI|SAT|SUN") String> workDays) {

    public PlanCapacityRequest {
        workDays = Copies.list(workDays);
    }
}
