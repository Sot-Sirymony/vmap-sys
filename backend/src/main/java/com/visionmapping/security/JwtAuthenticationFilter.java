package com.visionmapping.security;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.AuthSession;
import com.visionmapping.exception.ProblemWriter;
import com.visionmapping.exception.Problems;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.AuthSessionService;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.NonNull;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Signs a request in from its bearer token.
 *
 * <p>V10 (SEC-07-03, SEC-07-09): a token is accepted only when it is a valid
 * access token from this app (JwtService.parse) <b>and</b> the session it names
 * is still open <b>and</b> belongs to the same, active user. Ending a session —
 * logout, password change or reset, refresh-token reuse — therefore stops its
 * access tokens on their next request, not when they expire. The session and
 * its user come from one query, so this costs no more than the user lookup it
 * replaced. Anything else leaves the request anonymous, and the security rules
 * answer 401.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final AuthSessionService authSessionService;
    private final SecurityEventService securityEvents;
    private final ProblemWriter problemWriter;
    private final PermissionService permissions;

    /**
     * V72 (NFR-72-01): the app's own tokens are not accepted by the MCP server,
     * which only takes connector tokens (ConnectorTokenFilter), and the OAuth
     * endpoints authenticate apps, not users.
     */
    @Override
    protected boolean shouldNotFilter(@NonNull HttpServletRequest request) {
        if (ConnectorTokenFilter.isMcp(request)) {
            return true;
        }
        String path = request.getRequestURI().substring(request.getContextPath().length());
        return path.startsWith("/oauth/");
    }

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {
        String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")
                || SecurityContextHolder.getContext().getAuthentication() != null) {
            filterChain.doFilter(request, response);
            return;
        }

        try {
            JwtService.AccessToken token = jwtService.parse(authHeader.substring(7));
            Optional<AppUserPrincipal> principal = authSessionService.activeSession(token.sessionId())
                    .filter(session -> belongsTo(session, token.email()))
                    .map(session -> new AppUserPrincipal(session.getUser(), session.getId(), permissions.permissionsOf(session.getUser())))
                    .filter(AppUserPrincipal::isEnabled);
            if (principal.isPresent()) {
                UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                        principal.get(), null, principal.get().getAuthorities());
                authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                SecurityContextHolder.getContext().setAuthentication(authentication);
            } else {
                // A well-signed token for a session that has ended (logged out,
                // password changed, reused refresh token) or a disabled user.
                securityEvents.record(SecurityEventType.INVALID_TOKEN, SecurityOutcome.DENIED, "session",
                        token.sessionId(), "session ended or account disabled");
            }
        } catch (ExpiredJwtException expired) {
            // Routine: the client renews it. Not worth a log entry.
            log.debug("Rejecting request with an expired access token");
        } catch (JwtException | IllegalArgumentException exception) {
            log.debug("Rejecting request with invalid JWT: {}", exception.getMessage());
            securityEvents.record(SecurityEventType.INVALID_TOKEN, SecurityOutcome.DENIED, null, null,
                    exception.getClass().getSimpleName());
        } catch (RuntimeException checkFailed) {
            // V10 (SEC-10-01): the session could not be checked (database down,
            // timeout). Fail closed: refuse the request here rather than let it
            // continue, even to an endpoint that would have allowed anonymous use.
            refuseUnchecked(request, response, checkFailed);
            return;
        }

        filterChain.doFilter(request, response);
    }

    private void refuseUnchecked(HttpServletRequest request, HttpServletResponse response, RuntimeException cause)
            throws IOException {
        ProblemDetail body = Problems.of(HttpStatus.SERVICE_UNAVAILABLE,
                "We could not check your sign-in just now. Try again in a moment.", request.getRequestURI());
        log.error("Could not check the session on {} {} [ref {}]", request.getMethod(), request.getRequestURI(),
                Problems.reference(body), cause);
        problemWriter.write(response, body);
    }

    private static boolean belongsTo(AuthSession session, String email) {
        AppUser user = session.getUser();
        return user.getEmail().equals(email);
    }
}
