package com.visionmapping.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * V136 (FR-136-07): what the person asks of the Khmer assistant. The draft fields are the Khmer on screen, for the
 * follow-ups; word is the word to explain.
 */
public record VerseAssistRequest(
        @NotNull @Pattern(regexp = ACTIONS) String action,
        @Size(max = 4000) String verseText,
        @Size(max = 4000) String ownWords,
        @Size(max = 4000) String whyMatters,
        @Size(max = 60) String word) {

    public static final String ACTIONS = "TRANSLATE|SIMPLER|FORMAL|ANOTHER|EXPLAIN";
}
