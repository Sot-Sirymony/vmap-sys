package com.visionmapping.dto.request;

import com.visionmapping.util.Copies;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * V72 (FR-72-04): Allow, with the scopes left ticked on the consent page. The limit must stay at or above the size of
 * ConnectorScopes.SUPPORTED: the page sends plan.read and offline_access along with every ticked box.
 */
public record ConnectorApproveRequest(@Size(max = 20) List<@NotBlank @Size(max = 40) String> scopes) {

    public ConnectorApproveRequest {
        scopes = Copies.list(scopes);
    }
}
