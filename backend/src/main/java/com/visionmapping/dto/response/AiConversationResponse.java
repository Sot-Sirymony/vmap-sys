package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.time.Instant;
import java.util.List;
import java.util.Map;

/**
 * messages is null in the list and filled when one conversation is opened.
 * dreamId and section (V11, PB-FR-50) are set for a plan assistant conversation.
 * assistant is empty in the list.
 */
public record AiConversationResponse(
        Long id,
        String title,
        Instant updatedAt,
        List<AiMessageResponse> messages,
        Long dreamId,
        String section,
        // V84 (FR-84-07): the assistant's part of each reply, by reply id, when one conversation is opened.
        Map<Long, AssistantResponses.AssistantTurn> assistant) {
    public AiConversationResponse {
        messages = Copies.list(messages);
        assistant = Copies.map(assistant);
    }
}
