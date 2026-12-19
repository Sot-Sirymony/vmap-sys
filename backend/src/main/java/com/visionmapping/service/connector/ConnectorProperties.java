package com.visionmapping.service.connector;

import java.time.Duration;
import java.util.Arrays;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** V72: the connector's settings from application.yml ({@code app.connector}). */
@Component
public class ConnectorProperties {

    private final String issuer;
    private final String frontendUrl;
    private final List<String> allowedRedirectUris;
    private final Duration accessTokenLifetime;
    private final Duration refreshTokenLifetime;

    public ConnectorProperties(
            @Value("${app.connector.issuer:http://localhost:8080}") String issuer,
            @Value("${app.connector.frontend-url:http://localhost:5173}") String frontendUrl,
            @Value("${app.connector.allowed-redirect-uris:https://claude.ai/api/mcp/auth_callback}") String allowedRedirectUris,
            @Value("${app.connector.access-token-minutes:15}") long accessTokenMinutes,
            @Value("${app.connector.refresh-token-days:90}") long refreshTokenDays) {
        this.issuer = stripSlash(issuer);
        this.frontendUrl = stripSlash(frontendUrl);
        this.allowedRedirectUris = Arrays.stream(allowedRedirectUris.split(",")).map(String::trim).filter(uri -> !uri.isEmpty()).toList();
        this.accessTokenLifetime = Duration.ofMinutes(accessTokenMinutes);
        this.refreshTokenLifetime = Duration.ofDays(refreshTokenDays);
    }

    /** This backend's public address; the OAuth issuer. */
    public String issuer() {
        return issuer;
    }

    /** The address Claude connects to (FR-72-10). */
    public String mcpUrl() {
        return issuer + "/mcp";
    }

    public String frontendUrl() {
        return frontendUrl;
    }

    public List<String> allowedRedirectUris() {
        return allowedRedirectUris;
    }

    public Duration accessTokenLifetime() {
        return accessTokenLifetime;
    }

    public Duration refreshTokenLifetime() {
        return refreshTokenLifetime;
    }

    private static String stripSlash(String value) {
        String trimmed = value.trim();
        return trimmed.endsWith("/") ? trimmed.substring(0, trimmed.length() - 1) : trimmed;
    }
}
