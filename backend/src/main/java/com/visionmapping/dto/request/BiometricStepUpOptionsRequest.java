package com.visionmapping.dto.request;

import com.visionmapping.service.stepup.StepUpAction;
import jakarta.validation.constraints.NotNull;

/** V91 (FR-91-33): which action "Verify it's you" is for, before the device is asked. */
public record BiometricStepUpOptionsRequest(@NotNull StepUpAction action) {
}
