package com.visionmapping.dto.request;

import jakarta.validation.constraints.Size;

/** V134 (FR-134-16): an optional job description. It is sent with the request and not stored (D-134-2). */
public record CompareRequest(@Size(max = MAX_JOB_TEXT) String jobText) {

    public static final int MAX_JOB_TEXT = 6000;
}
