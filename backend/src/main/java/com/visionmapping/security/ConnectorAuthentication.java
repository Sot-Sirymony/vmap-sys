package com.visionmapping.security;

import com.visionmapping.service.connector.OAuthServerService;
import java.io.Serial;
import java.util.List;
import java.util.Set;
import org.springframework.lang.Nullable;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

/**
 * V72 (FR-72-11, BR-72-01, BR-72-02): a request from a connected app. The
 * principal is the user, with no permissions, so a coach's or admin's
 * connection reaches only their own plan; the scopes travel as
 * {@code SCOPE_...} authorities.
 */
public class ConnectorAuthentication extends AbstractAuthenticationToken {

    @Serial
    private static final long serialVersionUID = 1L;

    private final transient AppUserPrincipal principal;
    private final transient OAuthServerService.Access access;

    public ConnectorAuthentication(OAuthServerService.Access access) {
        super(access.scopes().stream().map(scope -> new SimpleGrantedAuthority("SCOPE_" + scope)).toList());
        this.principal = new AppUserPrincipal(access.user(), null, Set.of());
        this.access = access;
        setAuthenticated(true);
    }

    /** No credentials are kept once the token is checked. */
    @Override
    @Nullable
    public Object getCredentials() {
        return null;
    }

    @Override
    public AppUserPrincipal getPrincipal() {
        return principal;
    }

    public OAuthServerService.Access access() {
        return access;
    }

    public boolean hasScope(String scope) {
        return access.scopes().contains(scope);
    }

    public List<String> scopeList() {
        return access.scopes().stream().sorted().toList();
    }
}
