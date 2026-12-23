package com.visionmapping.security;

import com.visionmapping.entity.AppUser;
import java.util.function.Supplier;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;

/**
 * V87 (FR-87-14, NFR-87-10): runs one piece of work as the person a reminder's
 * link belongs to, so it goes through the same services, rules and user scope
 * as a press in the app. The identity has no permissions and no session.
 */
public final class ActingAs {

    private ActingAs() {
    }

    public static <T> T user(AppUser user, Supplier<T> work) {
        AppUserPrincipal principal = new AppUserPrincipal(user);
        SecurityContext before = SecurityContextHolder.getContext();
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(principal, null, principal.getAuthorities()));
        SecurityContextHolder.setContext(context);
        try {
            return work.get();
        } finally {
            SecurityContextHolder.setContext(before);
        }
    }
}
