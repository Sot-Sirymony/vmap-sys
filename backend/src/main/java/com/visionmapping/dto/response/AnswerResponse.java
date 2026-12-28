package com.visionmapping.dto.response;

import com.visionmapping.dto.request.AnswerUndo;
import com.visionmapping.util.Copies;
import java.util.List;

/** V106 (FR-106-06): every record an answer changed, and what Undo needs to put them back. */
public record AnswerResponse(List<MessageSentResponse.Change> changes, AnswerUndo undo) {

    public AnswerResponse {
        changes = Copies.list(changes);
    }
}
