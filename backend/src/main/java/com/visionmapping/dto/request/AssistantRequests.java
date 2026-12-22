package com.visionmapping.dto.request;

import com.visionmapping.util.Copies;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.Map;

/** V83 and V84: what the assistant's approval cards, permission form and test runs send. */
public final class AssistantRequests {

    private AssistantRequests() {
    }

    /** FR-83-08: Approve. language is for the assistant's next reply. */
    public record Approve(@Pattern(regexp = "en|km") String language) {
    }

    /** FR-83-08: Not this, with an optional reason. */
    public record Decline(@Size(max = 300) String reason, @Pattern(regexp = "en|km") String language) {
    }

    /** D-83-5: the six boxes. Boxes that need another are cleared when it is off. */
    public record Permissions(boolean seePlan, boolean changeItems, boolean archive, boolean reflections,
                              boolean sharing, boolean criticism) {
    }

    /** V84 (FR-84-10, D-84-3): Approve all for 2 or 3 cards of one reply, in order. */
    public record ApproveAll(@NotEmpty @Size(min = 2, max = 3) List<@NotNull Long> callIds,
                             @Pattern(regexp = "en|km") String language) {
        public ApproveAll {
            callIds = Copies.list(callIds);
        }
    }

    /**
     * V84 (FR-84-04, FR-84-05): one run of the assistant's test set. groups and
     * checks map a name to the share of cases passed, 0 to 1.
     */
    public record EvalRun(@NotBlank @Size(max = 60) String model,
                          @Min(1) @Max(1000) int cases,
                          @Min(0) @Max(1000) int passed,
                          @NotNull @Size(max = 20) Map<@Pattern(regexp = "[a-z_]{1,30}") String,
                                  @NotNull @DecimalMin("0") @DecimalMax("1") Double> groups,
                          @NotNull @Size(max = 10) Map<@Pattern(regexp = "[a-z_]{1,30}") String,
                                  @NotNull @DecimalMin("0") @DecimalMax("1") Double> checks,
                          @NotNull @Size(max = 1000) List<@Valid @NotNull Failed> failed) {
        public EvalRun {
            groups = Copies.map(groups);
            checks = Copies.map(checks);
            failed = Copies.list(failed);
        }
    }

    /** V84 (FR-84-04): a failed case and why, in words. */
    public record Failed(@NotBlank @Pattern(regexp = "AE-\\d{2,3}") String id, @NotBlank @Size(max = 500) String reason) {
    }
}
