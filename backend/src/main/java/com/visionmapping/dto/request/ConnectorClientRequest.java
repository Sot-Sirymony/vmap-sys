package com.visionmapping.dto.request;

import com.visionmapping.util.Copies;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;

/** V72 (Q-72-02): a fixed app client made by an admin. */
public record ConnectorClientRequest(@NotBlank @Size(max = 120) String name,
                                     @Size(max = 5) List<@NotBlank @Size(max = 500) String> redirectUris) {

    public ConnectorClientRequest {
        redirectUris = Copies.list(redirectUris);
    }
}
