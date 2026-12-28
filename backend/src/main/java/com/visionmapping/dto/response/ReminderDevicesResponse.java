package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.time.Instant;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * V87 (FR-87-17 to FR-87-23): available is false when the server has no
 * notification keys; nowhere is true when reminders are on but no place is left
 * to send them to. V118 (FR-118-21): notArriving is true after two failed days in a row or when a device was lost;
 * stoppedAt is when a device stopped taking notifications. A device's own address is never in the answer.
 */
public record ReminderDevicesResponse(boolean available, String publicKey, String place, boolean nowhere, List<Device> devices,
        boolean notArriving) {

    public ReminderDevicesResponse {
        devices = Copies.list(devices);
    }

    public record Device(Long id, String label, Instant addedAt, @Nullable Instant stoppedAt) {
    }
}
