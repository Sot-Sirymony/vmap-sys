package com.visionmapping.service.connector;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.OAuthClient;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.OAuthClientRepository;
import com.visionmapping.security.Permission;
import com.visionmapping.security.PermissionService;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.util.Copies;
import java.net.URI;
import java.time.Instant;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V72 (FR-72-02, Q-72-02): app clients an admin creates for a Claude Team or
 * Enterprise owner who wants a fixed client ID and secret. The secret is shown
 * once and kept only as a hash.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class ConnectorClientAdminService {

    private final OAuthClientRepository clients;
    private final PermissionService permissions;
    private final EntityLookup lookup;
    private final SecurityEventService securityEvents;
    private final ConnectorProperties properties;

    public record ClientView(Long id, String clientId, String name, List<String> redirectUris, boolean disabled,
                             Instant createdAt) {
        public ClientView {
            redirectUris = Copies.list(redirectUris);
        }
    }

    /** A new client, with its secret: the only time the secret is shown. */
    public record CreatedClient(ClientView client, String clientSecret) {
    }

    @Transactional(readOnly = true)
    public List<ClientView> list() {
        permissions.requireAny(lookup.currentUser(), ConnectorAccessService.NOT_ALLOWED, Permission.MANAGE_ROLES,
                Permission.VIEW_SECURITY_LOG);
        return clients.findByRegisteredByOrderByCreatedAtDesc(OAuthClient.BY_ADMIN).stream().map(ConnectorClientAdminService::view).toList();
    }

    public CreatedClient create(String name, List<String> redirectUris) {
        AppUser actor = permissions.require(lookup.currentUser(), Permission.MANAGE_ROLES, ConnectorAccessService.NOT_ALLOWED);
        List<String> uris = redirectUris == null ? List.of() : redirectUris.stream().map(String::trim).filter(uri -> !uri.isEmpty()).distinct().toList();
        if (uris.isEmpty()) {
            uris = List.of(properties.allowedRedirectUris().get(0));
        }
        for (String uri : uris) {
            URI parsed;
            try {
                parsed = URI.create(uri);
            } catch (IllegalArgumentException bad) {
                throw new BusinessRuleException("Each redirect address must be a full https address.");
            }
            if (!"https".equals(parsed.getScheme()) || parsed.getHost() == null || parsed.getFragment() != null) {
                throw new BusinessRuleException("Each redirect address must be a full https address.");
            }
        }
        String secret = ConnectorSecrets.newToken();
        OAuthClient client = clients.save(OAuthClient.builder()
                .clientId(ConnectorSecrets.newToken())
                .clientSecretHash(ConnectorSecrets.sha256Hex(secret))
                .name(name.strip())
                .redirectUris(String.join("\n", uris))
                .registeredBy(OAuthClient.BY_ADMIN)
                .build());
        securityEvents.recordFor(actor.getId(), SecurityEventType.CONNECTOR_CLIENT_REGISTERED, SecurityOutcome.SUCCESS,
                "oauth_client", client.getId(), client.getName());
        return new CreatedClient(view(client), secret);
    }

    /** Stops the client: its connections stop working and it cannot connect again. */
    public ClientView disable(Long id) {
        AppUser actor = permissions.require(lookup.currentUser(), Permission.MANAGE_ROLES, ConnectorAccessService.NOT_ALLOWED);
        OAuthClient client = clients.findById(id)
                .filter(found -> OAuthClient.BY_ADMIN.equals(found.getRegisteredBy()))
                .orElseThrow(() -> new ResourceNotFoundException("App client not found."));
        client.setDisabled(true);
        securityEvents.recordFor(actor.getId(), SecurityEventType.CONNECTOR_SETTINGS_CHANGED, SecurityOutcome.SUCCESS,
                "oauth_client", client.getId(), "client turned off");
        return view(client);
    }

    private static ClientView view(OAuthClient client) {
        return new ClientView(client.getId(), client.getClientId(), client.getName(), client.redirectUriList(),
                client.isDisabled(), client.getCreatedAt());
    }
}
