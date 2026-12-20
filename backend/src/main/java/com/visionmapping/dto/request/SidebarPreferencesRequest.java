package com.visionmapping.dto.request;

import com.visionmapping.util.Copies;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * V77 (FR-77-12, NFR-77-04): the sidebar choices. Group ids and link paths are
 * the frontend's own names; ids the sidebar no longer knows are ignored there,
 * so a later regroup never breaks a saved choice. The Wisdom group's switch is
 * Hide the wisdom tools (D-77-4), saved through the growth settings, not here.
 */
public record SidebarPreferencesRequest(
        @Size(max = 20) List<@NotBlank @Size(max = 40) String> hiddenGroups,
        @Size(max = 100) List<@NotBlank @Size(max = 80) String> hiddenLinks,
        @Size(max = 5) List<@NotBlank @Size(max = 80) String> pinned,
        @Size(max = 10) List<@NotBlank @Size(max = 40) String> signalsOff) {

    public SidebarPreferencesRequest {
        hiddenGroups = Copies.list(hiddenGroups);
        hiddenLinks = Copies.list(hiddenLinks);
        pinned = Copies.list(pinned);
        signalsOff = Copies.list(signalsOff);
    }
}
