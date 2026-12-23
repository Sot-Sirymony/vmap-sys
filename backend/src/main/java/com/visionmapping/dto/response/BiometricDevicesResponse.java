package com.visionmapping.dto.response;

import java.time.Instant;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * V91 (FR-91-17, FR-91-21): the person's fingerprint or face devices.
 *
 * @param allowed   biometric sign-in is on for this person now; if not, devices can only be renamed or removed
 * @param maxDevices how many devices a person may save (10)
 */
public record BiometricDevicesResponse(boolean allowed, int maxDevices, List<Device> devices) {

    public BiometricDevicesResponse {
        devices = com.visionmapping.util.Copies.list(devices);
    }

    /**
     * @param backedUp "Saved in your cloud account" (Apple, Google): it can also be used on the person's other devices
     * @param current  this session was opened with this device
     */
    public record Device(Long id, String name, Instant createdAt, @Nullable Instant lastUsedAt, boolean backedUp,
                         boolean current) {
    }
}
