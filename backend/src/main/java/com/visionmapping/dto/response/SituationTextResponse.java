package com.visionmapping.dto.response;

/** V134 (FR-134-13): the text that would be sent to AI, without emails, phone numbers and web addresses. */
public record SituationTextResponse(String text, boolean shortened) {
}
