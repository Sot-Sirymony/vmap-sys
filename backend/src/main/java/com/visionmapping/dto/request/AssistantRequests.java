package com.visionmapping.dto.request;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** V83: what the assistant's approval cards and permission form send. */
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
}
