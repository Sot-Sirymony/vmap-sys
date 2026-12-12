package com.visionmapping.dto.response;

import com.visionmapping.entity.enums.HelpStatus;
import com.visionmapping.entity.enums.PartnerStatus;
import com.visionmapping.util.Copies;
import java.time.LocalDate;
import java.util.List;

/**
 * V48 (FR-48-12, FR-48-14): a message marked Sent, every status that changed
 * with it, and what Undo needs to put them back.
 */
public record MessageSentResponse(CommunicationMessageResponse message, List<Change> changes, Undo undo) {

    public MessageSentResponse {
        changes = Copies.list(changes);
    }

    /** One record that changed: MESSAGE, HELPER or PARTNER, with its name and the statuses before and after. */
    public record Change(String kind, Long id, String name, String from, String to) {
    }

    /** What the message, helper link and partner were before; null where nothing changed. */
    public record Undo(LocalDate followUpDate, Long obstacleId, Long helperId, HelpStatus helpStatus, Long partnerId,
                       PartnerStatus partnerStatus) {
    }
}
