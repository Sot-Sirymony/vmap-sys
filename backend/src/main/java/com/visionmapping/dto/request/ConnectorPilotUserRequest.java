package com.visionmapping.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** V72 (Q-72-04): an account to add to the Claude connector pilot. */
public record ConnectorPilotUserRequest(@NotBlank @Email @Size(max = 160) String email) {
}
