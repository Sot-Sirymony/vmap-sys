package com.visionmapping.service.connector;

import com.visionmapping.dto.request.OAuthClientRegistrationRequest;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.OAuthAuthorizationRequest;
import com.visionmapping.entity.OAuthClient;
import com.visionmapping.entity.OAuthGrant;
import com.visionmapping.entity.OAuthToken;
import com.visionmapping.entity.enums.ConnectorMode;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.exception.TooManyRequestsException;
import com.visionmapping.repository.OAuthAuthorizationRequestRepository;
import com.visionmapping.repository.OAuthClientRepository;
import com.visionmapping.repository.OAuthGrantRepository;
import com.visionmapping.repository.OAuthTokenRepository;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.RequestRateLimiter;
import com.visionmapping.util.Copies;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V72 (FR-72-01 to FR-72-08): Sign in with VMS, an OAuth 2.1 authorization
 * server for the Claude connector.
 *
 * <p>The flow: Claude registers (DCR, FR-72-02) and sends the user's browser
 * to {@code /oauth/authorize}. That call is checked and saved as a request,
 * and the browser goes on to the VMS page {@code /connect}, where the user
 * signs in the usual way (FR-72-03) and allows or cancels (FR-72-04). Allowing
 * makes a one-time code that Claude trades, with its PKCE verifier, for an
 * access token (15 minutes, for {@code /mcp} only) and a refresh token that
 * rotates on every use (FR-72-06). A refresh token used twice ends the whole
 * connection. Codes, tokens, request keys and secrets are stored only as
 * SHA-256 hashes (NFR-72-01).
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class OAuthServerService {

    static final Duration REQUEST_LIFETIME = Duration.ofMinutes(10);
    static final Duration CODE_LIFETIME = Duration.ofMinutes(2);
    /** How often the last-used time of a connection is written, at most. */
    static final Duration LAST_USED_STEP = Duration.ofMinutes(1);
    static final Set<String> AUTH_METHODS = Set.of("none", "client_secret_post", "client_secret_basic");
    static final String REASON_REUSED = "refresh token used twice";
    static final String REASON_CODE_REUSED = "code used twice";
    static final String REASON_APP = "revoked by the app";
    static final String REASON_USER = "disconnected by the user";
    static final String OFF_MESSAGE = "The Claude connector is turned off.";
    static final String NOT_ALLOWED_MESSAGE = "The Claude connector isn't turned on for your account yet. Ask your admin.";
    static final String EXPIRED_MESSAGE = "This request has expired. Go back to Claude and connect again.";

    private final OAuthClientRepository clients;
    private final OAuthAuthorizationRequestRepository requests;
    private final OAuthGrantRepository grants;
    private final OAuthTokenRepository tokens;
    private final ConnectorAccessService access;
    private final ConnectorProperties properties;
    private final EntityLookup lookup;
    private final SecurityEventService securityEvents;
    private final RequestRateLimiter rateLimiter;
    private final Clock clock;

    // ---------------------------------------------------------------- metadata

    /** FR-72-01: RFC 8414 authorization server metadata. */
    @Transactional(readOnly = true)
    public Map<String, Object> authorizationServerMetadata() {
        requireOn();
        String issuer = properties.issuer();
        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("issuer", issuer);
        metadata.put("authorization_endpoint", issuer + "/oauth/authorize");
        metadata.put("token_endpoint", issuer + "/oauth/token");
        metadata.put("registration_endpoint", issuer + "/oauth/register");
        metadata.put("revocation_endpoint", issuer + "/oauth/revoke");
        metadata.put("response_types_supported", List.of("code"));
        metadata.put("grant_types_supported", List.of("authorization_code", "refresh_token"));
        metadata.put("code_challenge_methods_supported", List.of("S256"));
        metadata.put("token_endpoint_auth_methods_supported", List.of("none", "client_secret_post", "client_secret_basic"));
        metadata.put("revocation_endpoint_auth_methods_supported", List.of("none", "client_secret_post", "client_secret_basic"));
        metadata.put("scopes_supported", ConnectorScopes.SUPPORTED);
        metadata.put("authorization_response_iss_parameter_supported", true);
        metadata.put("service_documentation", properties.frontendUrl() + "/connect/claude");
        return metadata;
    }

    /** FR-72-10: RFC 9728 protected resource metadata for {@code /mcp}. */
    @Transactional(readOnly = true)
    public Map<String, Object> protectedResourceMetadata() {
        requireOn();
        Map<String, Object> metadata = new LinkedHashMap<>();
        metadata.put("resource", properties.mcpUrl());
        metadata.put("authorization_servers", List.of(properties.issuer()));
        metadata.put("scopes_supported", ConnectorScopes.SUPPORTED);
        metadata.put("bearer_methods_supported", List.of("header"));
        metadata.put("resource_name", "Vision Mapping");
        metadata.put("resource_documentation", properties.frontendUrl() + "/connect/claude");
        return metadata;
    }

    // ------------------------------------------------------------ registration

    /** FR-72-02: RFC 7591 dynamic client registration, limited to the allowed redirect addresses. */
    public Map<String, Object> register(OAuthClientRegistrationRequest metadata, String remoteKey) {
        requireOn();
        limit(RequestRateLimiter.Action.CONNECTOR_REGISTER, "ip:" + remoteKey);
        List<String> redirectUris = orEmpty(metadata.redirectUris()).stream().distinct().toList();
        if (redirectUris.isEmpty() || !properties.allowedRedirectUris().containsAll(redirectUris)) {
            throw new OAuthException("invalid_redirect_uri", "Only Claude's redirect address can be registered.");
        }
        String method = metadata.tokenEndpointAuthMethod() != null ? metadata.tokenEndpointAuthMethod() : "client_secret_basic";
        if (!AUTH_METHODS.contains(method)) {
            throw new OAuthException("invalid_client_metadata", "Unsupported token_endpoint_auth_method.");
        }
        if (!List.of("authorization_code", "refresh_token").containsAll(orEmpty(metadata.grantTypes()))) {
            throw new OAuthException("invalid_client_metadata", "Only authorization_code and refresh_token are supported.");
        }
        if (!List.of("code").containsAll(orEmpty(metadata.responseTypes()))) {
            throw new OAuthException("invalid_client_metadata", "Only the code response type is supported.");
        }
        String name = metadata.clientName() != null && !metadata.clientName().isBlank() ? metadata.clientName().strip() : "Claude";
        String secret = "none".equals(method) ? null : ConnectorSecrets.newToken();
        OAuthClient client = clients.save(OAuthClient.builder()
                .clientId(ConnectorSecrets.newToken())
                .clientSecretHash(secret == null ? null : ConnectorSecrets.sha256Hex(secret))
                .name(name.length() <= 120 ? name : name.substring(0, 120))
                .redirectUris(String.join("\n", redirectUris))
                .registeredBy(OAuthClient.BY_DCR)
                .build());
        securityEvents.recordAnonymous(SecurityEventType.CONNECTOR_CLIENT_REGISTERED, SecurityOutcome.SUCCESS,
                "oauth_client", client.getId(), client.getName());
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("client_id", client.getClientId());
        response.put("client_id_issued_at", clock.instant().getEpochSecond());
        if (secret != null) {
            response.put("client_secret", secret);
            response.put("client_secret_expires_at", 0);
        }
        response.put("client_name", client.getName());
        response.put("redirect_uris", redirectUris);
        response.put("grant_types", List.of("authorization_code", "refresh_token"));
        response.put("response_types", List.of("code"));
        response.put("token_endpoint_auth_method", method);
        return response;
    }

    // ------------------------------------------------------------ authorization

    /** The query of {@code /oauth/authorize}. */
    public record AuthorizeParams(String responseType, String clientId, String redirectUri, String scope, String state,
                                  String codeChallenge, String codeChallengeMethod, String resource) {
    }

    /**
     * FR-72-03: checks an authorize call and answers where the browser goes
     * next: the VMS consent page, or back to the app with an error. A bad
     * client or redirect address is never redirected to (RFC 6749 4.1.2.1);
     * it throws {@link OAuthException} for the page itself to show.
     */
    public URI authorize(AuthorizeParams params, String remoteKey) {
        OAuthClient client = Optional.ofNullable(params.clientId()).flatMap(clients::findByClientId)
                .filter(found -> !found.isDisabled())
                .orElseThrow(() -> new OAuthException("invalid_client", "This app is not known to Vision Mapping."));
        if (params.redirectUri() == null || !client.redirectUriList().contains(params.redirectUri())) {
            throw new OAuthException("invalid_request", "The redirect address does not match the app.");
        }
        String redirect = params.redirectUri();
        String state = params.state();
        if (state != null && state.length() > 500) {
            return errorRedirect(redirect, null, "invalid_request", "The state is too long.");
        }
        if (access.mode() == ConnectorMode.OFF) {
            return errorRedirect(redirect, state, "access_denied", OFF_MESSAGE);
        }
        if (!"code".equals(params.responseType())) {
            return errorRedirect(redirect, state, "unsupported_response_type", "Only the code response type is supported.");
        }
        if (params.codeChallenge() == null || params.codeChallenge().isBlank() || params.codeChallenge().length() > 128
                || !"S256".equals(params.codeChallengeMethod())) {
            return errorRedirect(redirect, state, "invalid_request", "PKCE with S256 is required.");
        }
        Set<String> scopes = new LinkedHashSet<>(ConnectorScopes.parse(params.scope()));
        if (!ConnectorScopes.allSupported(scopes)) {
            return errorRedirect(redirect, state, "invalid_scope", "Unknown scope.");
        }
        scopes.add(ConnectorScopes.PLAN_READ);
        if (params.resource() != null && !resourceMatches(params.resource())) {
            return errorRedirect(redirect, state, "invalid_target", "Unknown resource.");
        }
        try {
            rateLimiter.check(RequestRateLimiter.Action.CONNECTOR_AUTHORIZE, "ip:" + remoteKey);
        } catch (TooManyRequestsException tooMany) {
            return errorRedirect(redirect, state, "temporarily_unavailable", tooMany.getMessage());
        }
        String key = ConnectorSecrets.newToken();
        requests.save(OAuthAuthorizationRequest.builder()
                .requestKeyHash(ConnectorSecrets.sha256Hex(key))
                .client(client)
                .redirectUri(redirect)
                .scopes(ConnectorScopes.join(scopes))
                .state(state)
                .codeChallenge(params.codeChallenge())
                .expiresAt(clock.instant().plus(REQUEST_LIFETIME))
                .build());
        return URI.create(properties.frontendUrl() + "/connect?request=" + encode(key));
    }

    /** What the consent page shows (FR-72-04). */
    public record ConsentRequest(String appName, List<String> scopes, String redirectHost, Instant expiresAt,
                                 boolean allowed, @Nullable String notAllowedReason) {
        public ConsentRequest {
            scopes = Copies.list(scopes);
        }
    }

    @Transactional(readOnly = true)
    public ConsentRequest describe(String key) {
        OAuthAuthorizationRequest request = openRequest(key);
        AppUser user = lookup.currentUser();
        boolean allowed = access.allows(user);
        return new ConsentRequest(request.getClient().getName(), List.copyOf(splitScopes(request.getScopes())),
                URI.create(request.getRedirectUri()).getHost(), request.getExpiresAt(), allowed,
                allowed ? null : notAllowedReason());
    }

    /** FR-72-04, FR-72-05: Allow, with the scopes the user left ticked. Answers the address to send the browser to. */
    public URI approve(String key, @Nullable List<String> chosenScopes) {
        OAuthAuthorizationRequest request = openRequest(key);
        AppUser user = lookup.currentUser();
        if (!access.allows(user)) {
            throw new BusinessRuleException(notAllowedReason());
        }
        Set<String> requested = splitScopes(request.getScopes());
        Set<String> approved = new LinkedHashSet<>();
        approved.add(ConnectorScopes.PLAN_READ);
        if (chosenScopes == null) {
            approved.addAll(requested);
        } else {
            chosenScopes.stream().filter(requested::contains).forEach(approved::add);
        }
        if (requested.contains(ConnectorScopes.OFFLINE_ACCESS)) {
            approved.add(ConnectorScopes.OFFLINE_ACCESS);
        }
        // V72.1 (FR-72.1-25): archive and restore need the right to change the plan.
        // V74 (FR-74-27, FR-74-50): so do share links; the criticism log needs the reflections box.
        ConnectorScopes.dropOrphans(approved);
        String code = ConnectorSecrets.newToken();
        request.setUser(user);
        request.setApprovedScopes(ConnectorScopes.join(approved));
        request.setCodeHash(ConnectorSecrets.sha256Hex(code));
        request.setCodeExpiresAt(clock.instant().plus(CODE_LIFETIME));
        // The request cannot be answered twice.
        request.setExpiresAt(clock.instant());
        return redirectWith(request.getRedirectUri(), Map.of("code", code), request.getState());
    }

    /** FR-72-04: Cancel. The app hears access_denied. */
    public URI deny(String key) {
        OAuthAuthorizationRequest request = openRequest(key);
        request.setExpiresAt(clock.instant());
        return errorRedirect(request.getRedirectUri(), request.getState(), "access_denied", "The user did not allow the connection.");
    }

    // ------------------------------------------------------------------ tokens

    /** How the app identified itself at the token or revocation endpoint. */
    public record ClientCredentials(@Nullable String clientId, @Nullable String clientSecret) {
    }

    /** RFC 6749 5.1, without the user's data. */
    public record TokenResponse(String accessToken, long expiresIn, String refreshToken, String scope) {
    }

    /**
     * FR-72-06: the code, its redirect address and the PKCE verifier, for the first pair of tokens.
     * A refused exchange keeps what it wrote: a reused code must stay ending its connection.
     */
    @Transactional(noRollbackFor = OAuthException.class)
    public TokenResponse exchangeCode(ClientCredentials credentials, String code, String redirectUri, String codeVerifier) {
        OAuthClient client = authenticateClient(credentials);
        limit(RequestRateLimiter.Action.CONNECTOR_TOKEN, "client:" + client.getClientId());
        if (code == null || code.isBlank()) {
            throw new OAuthException("invalid_request", "The code is missing.");
        }
        OAuthAuthorizationRequest request = requests.findByCodeHash(ConnectorSecrets.sha256Hex(code))
                .orElseThrow(() -> OAuthException.invalidGrant("The code is not valid."));
        if (!request.getClient().getId().equals(client.getId())) {
            throw OAuthException.invalidGrant("The code is not valid.");
        }
        if (request.getCodeUsedAt() != null) {
            // RFC 6749 4.1.2: a code used twice ends what it gave.
            if (request.getGrantId() != null) {
                grants.findById(request.getGrantId()).ifPresent(grant -> revoke(grant, REASON_CODE_REUSED));
            }
            securityEvents.recordFor(request.getUser().getId(), SecurityEventType.CONNECTOR_TOKEN_REUSED, SecurityOutcome.DENIED,
                    "oauth_client", client.getId(), REASON_CODE_REUSED);
            throw OAuthException.invalidGrant("The code was already used.");
        }
        if (request.getCodeExpiresAt() == null || !request.getCodeExpiresAt().isAfter(clock.instant())) {
            throw OAuthException.invalidGrant("The code has expired.");
        }
        if (!request.getRedirectUri().equals(redirectUri)) {
            throw OAuthException.invalidGrant("The redirect address does not match.");
        }
        if (!ConnectorSecrets.pkceMatches(codeVerifier, request.getCodeChallenge())) {
            throw OAuthException.invalidGrant("The code verifier does not match.");
        }
        AppUser user = request.getUser();
        if (!access.allows(user)) {
            throw OAuthException.invalidGrant(NOT_ALLOWED_MESSAGE);
        }
        request.setCodeUsedAt(clock.instant());
        OAuthGrant grant = grants.save(OAuthGrant.builder()
                .user(user)
                .client(client)
                .scopes(request.getApprovedScopes())
                .lastUsedAt(clock.instant())
                .build());
        request.setGrantId(grant.getId());
        securityEvents.recordFor(user.getId(), SecurityEventType.CONNECTOR_CONNECTED, SecurityOutcome.SUCCESS,
                "oauth_grant", grant.getId(), client.getName() + ": " + grant.getScopes());
        return issue(grant);
    }

    /** FR-72-06: a refresh token for a new pair. Used twice, it ends the connection, and that stays even though the call fails. */
    @Transactional(noRollbackFor = OAuthException.class)
    public TokenResponse refresh(ClientCredentials credentials, String refreshToken) {
        OAuthClient client = authenticateClient(credentials);
        limit(RequestRateLimiter.Action.CONNECTOR_TOKEN, "client:" + client.getClientId());
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new OAuthException("invalid_request", "The refresh token is missing.");
        }
        OAuthToken token = tokens.findWithGrant(ConnectorSecrets.sha256Hex(refreshToken))
                .filter(found -> OAuthToken.REFRESH.equals(found.getKind()))
                .orElseThrow(() -> OAuthException.invalidGrant("The refresh token is not valid."));
        OAuthGrant grant = token.getGrant();
        if (!grant.getClient().getId().equals(client.getId())) {
            throw OAuthException.invalidGrant("The refresh token is not valid.");
        }
        if (token.getUsedAt() != null) {
            if (grant.isActive()) {
                revoke(grant, REASON_REUSED);
            }
            securityEvents.recordFor(grant.getUser().getId(), SecurityEventType.CONNECTOR_TOKEN_REUSED, SecurityOutcome.DENIED,
                    "oauth_grant", grant.getId(), REASON_REUSED);
            throw OAuthException.invalidGrant("The refresh token was already used.");
        }
        if (!grant.isActive() || !token.getExpiresAt().isAfter(clock.instant())) {
            throw OAuthException.invalidGrant("The connection has ended. Connect again.");
        }
        if (!access.allows(grant.getUser())) {
            throw OAuthException.invalidGrant(NOT_ALLOWED_MESSAGE);
        }
        token.setUsedAt(clock.instant());
        grant.setRefreshCount(grant.getRefreshCount() + 1);
        return issue(grant);
    }

    /** RFC 7009: ends the connection a token belongs to. Answers the same whether or not the token was known. */
    public void revokeToken(ClientCredentials credentials, @Nullable String token) {
        OAuthClient client = authenticateClient(credentials);
        if (token == null || token.isBlank()) {
            return;
        }
        tokens.findWithGrant(ConnectorSecrets.sha256Hex(token))
                .map(OAuthToken::getGrant)
                .filter(grant -> grant.getClient().getId().equals(client.getId()) && grant.isActive())
                .ifPresent(grant -> revoke(grant, REASON_APP));
    }

    /** A connected app's access to one user's plan (FR-72-10, FR-72-11). */
    public record Access(AppUser user, OAuthGrant grant, Set<String> scopes) {
        public Access {
            scopes = Copies.set(scopes);
        }
    }

    /**
     * Every MCP request: the access token's user and scopes, when the token is
     * an access token that has not run out, its connection is open, and the
     * user may still use the connector. Empty otherwise.
     */
    public Optional<Access> authenticate(String accessToken) {
        if (accessToken == null || accessToken.isBlank()) {
            return Optional.empty();
        }
        Instant now = clock.instant();
        return tokens.findWithGrant(ConnectorSecrets.sha256Hex(accessToken))
                .filter(token -> OAuthToken.ACCESS.equals(token.getKind()) && token.getExpiresAt().isAfter(now))
                .map(OAuthToken::getGrant)
                .filter(grant -> grant.isActive() && !grant.getClient().isDisabled())
                .filter(grant -> access.allows(grant.getUser()))
                .map(grant -> {
                    if (grant.getLastUsedAt() == null || grant.getLastUsedAt().plus(LAST_USED_STEP).isBefore(now)) {
                        grant.setLastUsedAt(now);
                    }
                    return new Access(grant.getUser(), grant, grant.scopeSet());
                });
    }

    /** FR-72-07: Disconnect, from Account → Connected apps. */
    public void disconnect(Long grantId) {
        OAuthGrant grant = grants.findOwned(grantId, lookup.userId())
                .filter(OAuthGrant::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Connected app not found."));
        revoke(grant, REASON_USER);
    }

    /** Nightly: tokens and requests long past their time. Grants stay, for Connected apps and the change log. */
    @Scheduled(cron = "${app.connector.tidy-cron:0 40 3 * * *}")
    public void tidyUp() {
        Instant cutoff = clock.instant().minus(Duration.ofDays(7));
        int tokensGone = tokens.deleteExpired(cutoff);
        int requestsGone = requests.deleteExpired(cutoff);
        log.info("Connector tidy-up: {} tokens and {} requests removed", tokensGone, requestsGone);
    }

    // ----------------------------------------------------------------- helpers

    private TokenResponse issue(OAuthGrant grant) {
        Instant now = clock.instant();
        String accessToken = ConnectorSecrets.newToken();
        String refreshToken = ConnectorSecrets.newToken();
        tokens.save(OAuthToken.builder().grant(grant).kind(OAuthToken.ACCESS)
                .tokenHash(ConnectorSecrets.sha256Hex(accessToken))
                .expiresAt(now.plus(properties.accessTokenLifetime())).build());
        tokens.save(OAuthToken.builder().grant(grant).kind(OAuthToken.REFRESH)
                .tokenHash(ConnectorSecrets.sha256Hex(refreshToken))
                .expiresAt(now.plus(properties.refreshTokenLifetime())).build());
        return new TokenResponse(accessToken, properties.accessTokenLifetime().toSeconds(), refreshToken, grant.getScopes());
    }

    private void revoke(OAuthGrant grant, String reason) {
        grant.setRevokedAt(clock.instant());
        grant.setRevokedReason(reason);
        securityEvents.recordFor(grant.getUser().getId(), SecurityEventType.CONNECTOR_DISCONNECTED, SecurityOutcome.SUCCESS,
                "oauth_grant", grant.getId(), grant.getClient().getName() + ": " + reason);
    }

    private OAuthClient authenticateClient(ClientCredentials credentials) {
        if (credentials == null || credentials.clientId() == null || credentials.clientId().isBlank()) {
            throw OAuthException.invalidClient();
        }
        OAuthClient client = clients.findByClientId(credentials.clientId())
                .filter(found -> !found.isDisabled())
                .orElseThrow(OAuthException::invalidClient);
        if (client.isConfidential()) {
            String secret = credentials.clientSecret();
            if (secret == null || !ConnectorSecrets.sameHash(ConnectorSecrets.sha256Hex(secret), client.getClientSecretHash())) {
                throw OAuthException.invalidClient();
            }
        }
        return client;
    }

    private OAuthAuthorizationRequest openRequest(String key) {
        if (key == null || key.isBlank()) {
            throw new ResourceNotFoundException(EXPIRED_MESSAGE);
        }
        return requests.findByRequestKeyHash(ConnectorSecrets.sha256Hex(key))
                .filter(request -> request.getExpiresAt().isAfter(clock.instant()) && request.getCodeHash() == null)
                .orElseThrow(() -> new ResourceNotFoundException(EXPIRED_MESSAGE));
    }

    private String notAllowedReason() {
        return access.mode() == ConnectorMode.OFF ? OFF_MESSAGE : NOT_ALLOWED_MESSAGE;
    }

    private void requireOn() {
        if (access.mode() == ConnectorMode.OFF) {
            throw new ResourceNotFoundException(OFF_MESSAGE);
        }
    }

    private void limit(RequestRateLimiter.Action action, String key) {
        try {
            rateLimiter.check(action, key);
        } catch (TooManyRequestsException tooMany) {
            throw new OAuthException("temporarily_unavailable", tooMany.getMessage(), org.springframework.http.HttpStatus.TOO_MANY_REQUESTS);
        }
    }

    private boolean resourceMatches(String resource) {
        String trimmed = resource.endsWith("/") ? resource.substring(0, resource.length() - 1) : resource;
        return trimmed.equals(properties.mcpUrl()) || trimmed.equals(properties.issuer());
    }

    private URI errorRedirect(String redirectUri, @Nullable String state, String error, String description) {
        Map<String, String> params = new LinkedHashMap<>();
        params.put("error", error);
        params.put("error_description", description);
        return redirectWith(redirectUri, params, state);
    }

    /** RFC 6749 4.1.2 and RFC 9207: the answer's parameters, the state as sent, and who answered. */
    private URI redirectWith(String redirectUri, Map<String, String> params, @Nullable String state) {
        StringBuilder target = new StringBuilder(redirectUri);
        char separator = redirectUri.contains("?") ? '&' : '?';
        Map<String, String> all = new LinkedHashMap<>(params);
        if (state != null) {
            all.put("state", state);
        }
        all.put("iss", properties.issuer());
        for (Map.Entry<String, String> entry : all.entrySet()) {
            target.append(separator).append(entry.getKey()).append('=').append(encode(entry.getValue()));
            separator = '&';
        }
        return URI.create(target.toString());
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    private static List<String> orEmpty(@Nullable List<String> values) {
        return values == null ? List.of() : values;
    }

    private static Set<String> splitScopes(String scopes) {
        return new LinkedHashSet<>(ConnectorScopes.parse(scopes));
    }
}
