package com.visionmapping.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import org.jspecify.annotations.Nullable;

/**
 * The session handed back by register/login.
 *
 * <p>{@code appearance} rides along by design (FR-39.6): fetching the theme in a
 * separate request after sign-in would paint the default theme first and swap it
 * a moment later — the most visible possible bug in a theming feature. Returning
 * it with the session makes the first paint correct.
 *
 * <p>V10 (SEC-07-04): {@code token} is the short-lived access token, kept in
 * memory by the client; {@code refreshToken} renews it and is kept in browser
 * storage; {@code expiresIn} is the access token's lifetime in seconds.
 *
 * <p>V21 (TF-FR-21): {@code deviceToken} is present only right after a second
 * step with "Remember this device"; the browser keeps it and sends it with
 * later sign-ins.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record AuthResponse(
        String token,
        String tokenType,
        Long userId,
        String fullName,
        String email,
        String role,
        /** V23 (UM-FR-05): the role's permission keys, for menus and buttons. The server checks again. */
        java.util.List<String> permissions,
        AppearancePreferencesResponse appearance,
        String refreshToken,
        long expiresIn,
        @Nullable String deviceToken,
        /** V126 (FR-126-12): travels with the session, so the first screen is already right. Null: never chosen. */
        @Nullable Boolean sidebarHidden,
        /** V111 (FR-111-01): the person's own time zone, so the first screen knows which day it is. Null: none saved. */
        @Nullable String timeZone,
        /** V114 (FR-114-04): en or km, so the first page is already in it. Null: this account never had one. */
        @Nullable String language
) implements SignInAnswer {

    public AuthResponse {
        permissions = com.visionmapping.util.Copies.list(permissions);
    }
}
