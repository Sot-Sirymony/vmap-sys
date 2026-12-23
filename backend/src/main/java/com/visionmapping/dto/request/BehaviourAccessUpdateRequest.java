package com.visionmapping.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.jspecify.annotations.Nullable;

/**
 * V92 (FR-92-01, FR-92-02, FR-92-05, FR-92-07): the behaviour check switches.
 * A missing field keeps its current value.
 *
 * @param behaviourCheck switch 1, for the whole system
 * @param forUsers       switch 2, people who are not Admins may use it
 * @param action         RECORD ("Only record (test)") or ASK ("Ask to verify")
 * @param reason         why, for the security log
 */
public record BehaviourAccessUpdateRequest(
        @Nullable Boolean behaviourCheck,
        @Nullable Boolean forUsers,
        @Nullable @Pattern(regexp = "RECORD|ASK") String action,
        @NotBlank @Size(min = 10, max = 300) String reason) {
}
