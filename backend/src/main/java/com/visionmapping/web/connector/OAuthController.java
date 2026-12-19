package com.visionmapping.web.connector;

import com.visionmapping.dto.request.OAuthClientRegistrationRequest;
import com.visionmapping.service.connector.OAuthException;
import com.visionmapping.service.connector.OAuthServerService;
import com.visionmapping.service.connector.OAuthServerService.ClientCredentials;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * V72 (FR-72-01, FR-72-02, FR-72-03, FR-72-06, FR-72-10): the OAuth
 * endpoints and metadata of Sign in with VMS, at the paths Claude looks for.
 * They sit outside {@code /api} because OAuth clients expect them at the
 * issuer's root, and they answer errors in the OAuth shape.
 *
 * <p>Kept out of the {@code controller} package on purpose: RFC 6749, 7591,
 * 7009, 8414 and 9728 fix these paths, form bodies and error shapes, so the
 * BRD 33 REST standard does not apply.
 */
@RestController
@RequiredArgsConstructor
@Tag(name = "Sign in with VMS", description = "OAuth 2.1 for connected apps such as Claude")
public class OAuthController {

    private final OAuthServerService oauth;

    @Operation(summary = "Authorization server metadata (RFC 8414)")
    @GetMapping(value = {"/.well-known/oauth-authorization-server", "/.well-known/oauth-authorization-server/mcp"},
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> authorizationServer() {
        return ResponseEntity.ok().cacheControl(CacheControl.noCache()).body(oauth.authorizationServerMetadata());
    }

    @Operation(summary = "Protected resource metadata for /mcp (RFC 9728)")
    @GetMapping(value = {"/.well-known/oauth-protected-resource", "/.well-known/oauth-protected-resource/mcp"},
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> protectedResource() {
        return ResponseEntity.ok().cacheControl(CacheControl.noCache()).body(oauth.protectedResourceMetadata());
    }

    @Operation(summary = "Register an app (RFC 7591)")
    @PostMapping(value = "/oauth/register", consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> register(@RequestBody OAuthClientRegistrationRequest metadata,
                                                        HttpServletRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore())
                .body(oauth.register(metadata, request.getRemoteAddr()));
    }

    @Operation(summary = "Start connecting an app: on to the VMS consent page")
    @GetMapping("/oauth/authorize")
    public ResponseEntity<Void> authorize(@RequestParam(name = "response_type", required = false) String responseType,
                                          @RequestParam(name = "client_id", required = false) String clientId,
                                          @RequestParam(name = "redirect_uri", required = false) String redirectUri,
                                          @RequestParam(name = "scope", required = false) String scope,
                                          @RequestParam(name = "state", required = false) String state,
                                          @RequestParam(name = "code_challenge", required = false) String codeChallenge,
                                          @RequestParam(name = "code_challenge_method", required = false) String codeChallengeMethod,
                                          @RequestParam(name = "resource", required = false) String resource,
                                          HttpServletRequest request) {
        var params = new OAuthServerService.AuthorizeParams(responseType, clientId, redirectUri, scope, state,
                codeChallenge, codeChallengeMethod, resource);
        return ResponseEntity.status(HttpStatus.FOUND).location(oauth.authorize(params, request.getRemoteAddr()))
                .cacheControl(CacheControl.noStore()).build();
    }

    @Operation(summary = "Trade a code or refresh token for tokens")
    @PostMapping(value = "/oauth/token", consumes = MediaType.APPLICATION_FORM_URLENCODED_VALUE,
            produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> token(@RequestParam MultiValueMap<String, String> form,
                                                     @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        ClientCredentials credentials = credentials(form, authorization);
        String grantType = form.getFirst("grant_type");
        OAuthServerService.TokenResponse tokens;
        if ("authorization_code".equals(grantType)) {
            tokens = oauth.exchangeCode(credentials, form.getFirst("code"), form.getFirst("redirect_uri"),
                    form.getFirst("code_verifier"));
        } else if ("refresh_token".equals(grantType)) {
            tokens = oauth.refresh(credentials, form.getFirst("refresh_token"));
        } else {
            throw new OAuthException("unsupported_grant_type", "Use authorization_code or refresh_token.");
        }
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("access_token", tokens.accessToken());
        body.put("token_type", "Bearer");
        body.put("expires_in", tokens.expiresIn());
        body.put("refresh_token", tokens.refreshToken());
        body.put("scope", tokens.scope());
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).header("Pragma", "no-cache").body(body);
    }

    @Operation(summary = "Revoke a token and the connection it belongs to (RFC 7009)")
    @PostMapping(value = "/oauth/revoke", consumes = MediaType.APPLICATION_FORM_URLENCODED_VALUE)
    public ResponseEntity<Void> revoke(@RequestParam MultiValueMap<String, String> form,
                                       @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        oauth.revokeToken(credentials(form, authorization), form.getFirst("token"));
        return ResponseEntity.ok().build();
    }

    @ExceptionHandler(OAuthException.class)
    public ResponseEntity<Map<String, String>> oauthError(OAuthException failure) {
        Map<String, String> body = new LinkedHashMap<>();
        body.put("error", failure.error());
        body.put("error_description", failure.getMessage());
        ResponseEntity.BodyBuilder response = ResponseEntity.status(failure.status()).cacheControl(CacheControl.noStore());
        if (failure.status() == HttpStatus.UNAUTHORIZED) {
            response.header(HttpHeaders.WWW_AUTHENTICATE, "Basic realm=\"vision-mapping\"");
        }
        return response.contentType(MediaType.APPLICATION_JSON).body(body);
    }

    /** RFC 6749 2.3.1: HTTP Basic (URL-encoded id and secret) or the form's client_id and client_secret. */
    static ClientCredentials credentials(MultiValueMap<String, String> form, String authorization) {
        if (authorization != null && authorization.regionMatches(true, 0, "Basic ", 0, 6)) {
            try {
                String decoded = new String(Base64.getDecoder().decode(authorization.substring(6).trim()), StandardCharsets.UTF_8);
                int colon = decoded.indexOf(':');
                if (colon < 0) {
                    throw OAuthException.invalidClient();
                }
                return new ClientCredentials(URLDecoder.decode(decoded.substring(0, colon), StandardCharsets.UTF_8),
                        URLDecoder.decode(decoded.substring(colon + 1), StandardCharsets.UTF_8));
            } catch (IllegalArgumentException badHeader) {
                throw OAuthException.invalidClient();
            }
        }
        return new ClientCredentials(form.getFirst("client_id"), form.getFirst("client_secret"));
    }
}
