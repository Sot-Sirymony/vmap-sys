package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.util.List;

/**
 * V136: a draft, an explanation or the crisis message. Nothing is saved. alreadyKhmer names the parts that were not
 * sent because they are Khmer already (FR-136-02).
 */
public record VerseAssistResponse(
        String verseText,
        String ownWords,
        String whyMatters,
        String explanation,
        String crisisReply,
        List<String> alreadyKhmer,
        String source) {

    public VerseAssistResponse {
        alreadyKhmer = Copies.list(alreadyKhmer);
    }
}
