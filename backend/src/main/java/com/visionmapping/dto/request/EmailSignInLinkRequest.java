package com.visionmapping.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.jspecify.annotations.Nullable;

/**
 * V93 (FR-93-25, FR-93-26, FR-93-28): the link's secret, read from after "#" by the link page.
 *
 * @param browserId   this browser's key, when it has one; the same browser keeps "Keep me signed in" and the page
 * @param rememberMe  only used in another browser, where the box starts unticked (FR-93-28)
 */
public record EmailSignInLinkRequest(
        @NotBlank @Size(max = 100) String link,
        @Nullable @Size(max = 100) String browserId,
        @Nullable Boolean rememberMe,
        @Nullable @Size(max = 100) String deviceToken) {
}
