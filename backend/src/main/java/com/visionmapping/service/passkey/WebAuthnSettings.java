package com.visionmapping.service.passkey;

import java.net.URI;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * V91 (BRD 91.0.0, FR-91-11, L-3): the passkey address (RP ID) and the site
 * addresses (origins) a passkey may be used from, from {@code WEBAUTHN_RP_ID}
 * and {@code WEBAUTHN_ORIGINS}.
 *
 * <p>Biometric sign-in is available only when both are set and valid: the RP
 * ID is a bare host name (not a shared suffix such as {@code onrender.com}),
 * and every origin is {@code https} (or {@code http://localhost} for
 * development) on that host or one of its subdomains. Otherwise switch 1 shows
 * "Not set up on this server" and cannot be turned on.
 */
@Slf4j
@Component
public class WebAuthnSettings {

    /** Hosts on the Public Suffix List that VMS could be deployed under; browsers refuse them as an RP ID. */
    private static final Set<String> SHARED_SUFFIXES = Set.of("onrender.com", "herokuapp.com", "vercel.app",
            "netlify.app", "github.io", "pages.dev", "web.app", "firebaseapp.com", "azurewebsites.net");
    private static final String LOCALHOST = "localhost";

    private final String rpId;
    private final String rpName;
    private final List<String> origins;
    private final boolean valid;

    public WebAuthnSettings(@Value("${app.webauthn.rp-id:}") String rpId,
                            @Value("${app.webauthn.origins:}") String origins,
                            @Value("${app.webauthn.rp-name:Vision Map}") String rpName) {
        this.rpId = rpId == null ? "" : rpId.trim().toLowerCase(Locale.ROOT);
        this.rpName = rpName == null || rpName.isBlank() ? "Vision Map" : rpName.trim();
        this.origins = origins == null ? List.of() : Arrays.stream(origins.split(","))
                .map(String::trim).filter(origin -> !origin.isEmpty())
                .map(origin -> origin.endsWith("/") ? origin.substring(0, origin.length() - 1) : origin)
                .distinct().toList();
        this.valid = validRpId(this.rpId) && !this.origins.isEmpty()
                && this.origins.stream().allMatch(origin -> validOrigin(origin, this.rpId));
        if (!this.rpId.isEmpty() && !valid) {
            log.warn("Biometric sign-in is not available: WEBAUTHN_RP_ID or WEBAUTHN_ORIGINS is not valid.");
        }
    }

    /** FR-91-11: whether the passkey address is set and valid on this server. */
    public boolean available() {
        return valid;
    }

    public String rpId() {
        return rpId;
    }

    public String rpName() {
        return rpName;
    }

    public Set<String> origins() {
        return origins.stream().collect(Collectors.toUnmodifiableSet());
    }

    static boolean validRpId(String host) {
        if (host.isEmpty() || SHARED_SUFFIXES.contains(host)) {
            return false;
        }
        if (LOCALHOST.equals(host)) {
            return true;
        }
        return host.contains(".") && !host.startsWith(".") && !host.endsWith(".")
                && host.matches("[a-z0-9.-]+") && !host.matches("[0-9.]+");
    }

    static boolean validOrigin(String origin, String rpId) {
        URI uri;
        try {
            uri = new URI(origin);
        } catch (java.net.URISyntaxException bad) {
            return false;
        }
        String host = uri.getHost();
        if (host == null || uri.getRawPath() != null && !uri.getRawPath().isEmpty() || uri.getRawQuery() != null) {
            return false;
        }
        host = host.toLowerCase(Locale.ROOT);
        boolean sameSite = host.equals(rpId) || host.endsWith("." + rpId);
        boolean secure = "https".equals(uri.getScheme()) || "http".equals(uri.getScheme()) && LOCALHOST.equals(host);
        return sameSite && secure;
    }
}
