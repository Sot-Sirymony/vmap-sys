package com.visionmapping.security;

import com.visionmapping.service.connector.ConnectorProperties;
import com.visionmapping.service.connector.OAuthServerService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.NonNull;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * V72 (FR-72-10, NFR-72-01): signs a request to {@code /mcp} in from a
 * connector access token, and only from one: the app's own access tokens are
 * not accepted here (JwtAuthenticationFilter skips {@code /mcp}), and
 * connector tokens are accepted nowhere else. Without a valid token the
 * answer is 401 with the {@code WWW-Authenticate} header that tells Claude
 * where to sign in (RFC 9728 section 5.1).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ConnectorTokenFilter extends OncePerRequestFilter {

    public static final String MCP_PATH = "/mcp";

    private final OAuthServerService oauth;
    private final ConnectorProperties properties;

    @Override
    protected boolean shouldNotFilter(@NonNull HttpServletRequest request) {
        return !isMcp(request);
    }

    public static boolean isMcp(HttpServletRequest request) {
        String path = request.getRequestURI().substring(request.getContextPath().length());
        return path.equals(MCP_PATH) || path.startsWith(MCP_PATH + "/");
    }

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request, @NonNull HttpServletResponse response,
                                    @NonNull FilterChain filterChain) throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header == null || !header.regionMatches(true, 0, "Bearer ", 0, 7)) {
            challenge(response, null);
            return;
        }
        try {
            var access = oauth.authenticate(header.substring(7).trim());
            if (access.isEmpty()) {
                challenge(response, "invalid_token");
                return;
            }
            SecurityContextHolder.getContext().setAuthentication(new ConnectorAuthentication(access.get()));
        } catch (RuntimeException checkFailed) {
            // Fail closed, as JwtAuthenticationFilter does (SEC-10-01).
            log.error("Could not check a connector token", checkFailed);
            response.setStatus(HttpServletResponse.SC_SERVICE_UNAVAILABLE);
            return;
        }
        filterChain.doFilter(request, response);
    }

    private void challenge(HttpServletResponse response, String error) throws IOException {
        String metadata = properties.issuer() + "/.well-known/oauth-protected-resource" + MCP_PATH;
        StringBuilder value = new StringBuilder("Bearer resource_metadata=\"").append(metadata).append('"');
        if (error != null) {
            value.append(", error=\"").append(error).append('"');
        }
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setHeader("WWW-Authenticate", value.toString());
        response.setContentType("application/json");
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write(error == null
                ? "{\"error\":\"unauthorized\",\"error_description\":\"Sign in with Vision Mapping first.\"}"
                : "{\"error\":\"invalid_token\",\"error_description\":\"The token is not valid or has expired.\"}");
    }
}
