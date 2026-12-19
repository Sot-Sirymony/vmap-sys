package com.visionmapping.dto.request;

import com.visionmapping.util.Copies;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

/** V72 (FR-72-04): Allow, with the scopes left ticked on the consent page. */
public record ConnectorApproveRequest(@Size(max = 5) List<@NotBlank @Size(max = 40) String> scopes) {

    public ConnectorApproveRequest {
        scopes = Copies.list(scopes);
    }
}
