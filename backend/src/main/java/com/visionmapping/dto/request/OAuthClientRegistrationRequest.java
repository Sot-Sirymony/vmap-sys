package com.visionmapping.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.visionmapping.util.Copies;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * V72 (FR-72-02, Q-72-02): the client metadata of an RFC 7591 registration.
 * Only the fields VMS reads are kept; the rest (logo, contacts, scope and so
 * on) are ignored. The service checks every value and answers in the OAuth
 * error shape, so this record carries limits but is not bound with @Valid.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record OAuthClientRegistrationRequest(
        @JsonProperty("redirect_uris") @Size(max = 5) List<@Size(max = 500) String> redirectUris,
        @JsonProperty("token_endpoint_auth_method") @Size(max = 40) String tokenEndpointAuthMethod,
        @JsonProperty("grant_types") @Size(max = 5) List<@Size(max = 40) String> grantTypes,
        @JsonProperty("response_types") @Size(max = 5) List<@Size(max = 40) String> responseTypes,
        @JsonProperty("client_name") @Size(max = 200) String clientName) {

    public OAuthClientRegistrationRequest {
        // A missing list stays null ("none given"); the service applies the RFC 7591 defaults.
        redirectUris = Copies.list(redirectUris);
        grantTypes = Copies.list(grantTypes);
        responseTypes = Copies.list(responseTypes);
    }
}
