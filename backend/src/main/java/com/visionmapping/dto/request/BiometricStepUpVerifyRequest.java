package com.visionmapping.dto.request;

import com.visionmapping.service.stepup.StepUpAction;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

/** V91 (FR-91-33, FR-91-34): the device's answer for one action of "Verify it's you". */
public record BiometricStepUpVerifyRequest(@NotNull StepUpAction action, @NotNull @Valid PasskeyCredentialRequest credential) {
}
