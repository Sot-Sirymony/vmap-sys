package com.visionmapping.dto.response;

import org.jspecify.annotations.Nullable;

/**
 * One exchange: what the participant sent and the reply, already saved.
 * V83: assistant is what the assistant looked up and the changes it waits to
 * have approved; null when it used no tools.
 */
public record AiChatTurnResponse(
        Long conversationId,
        String title,
        AiMessageResponse participantMessage,
        AiMessageResponse reply,
        AssistantResponses.@Nullable AssistantTurn assistant) {

    public AiChatTurnResponse(Long conversationId, String title, AiMessageResponse participantMessage, AiMessageResponse reply) {
        this(conversationId, title, participantMessage, reply, null);
    }

    public AiChatTurnResponse withAssistant(AssistantResponses.AssistantTurn turn) {
        return new AiChatTurnResponse(conversationId, title, participantMessage, reply, turn);
    }
}
