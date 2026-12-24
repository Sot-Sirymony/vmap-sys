package com.visionmapping.dto.request;

import com.visionmapping.util.Copies;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;

/** V90: what the app sends about a batch. */
public final class PlanBatchRequests {

    private PlanBatchRequests() {
    }

    /** FR-90-07, FR-90-08: the rows the person unticked, and the language of the end message. */
    public record BatchApproval(@Size(max = 200) List<Integer> untick, @Pattern(regexp = "en|km") String language) {
        public BatchApproval {
            untick = Copies.list(untick);
        }
    }
}
