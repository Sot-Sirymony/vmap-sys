package com.visionmapping.service.connector;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.ConnectorChange;
import com.visionmapping.entity.OAuthGrant;
import com.visionmapping.repository.ConnectorChangeRepository;
import com.visionmapping.repository.OAuthGrantRepository;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.util.Copies;
import java.time.Instant;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** V72 (FR-72-07, FR-72-18, FR-72-20): Account → Connected apps, for the signed-in user's own connections only. */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ConnectedAppsService {

    static final int CHANGES_SHOWN = 20;

    private final OAuthGrantRepository grants;
    private final ConnectorChangeRepository changes;
    private final ConnectorAccessService access;
    private final ConnectorProperties properties;
    private final EntityLookup lookup;

    /** One connected app. */
    public record ConnectedApp(Long id, String appName, List<String> scopes, Instant connectedAt, Instant lastUsedAt) {
        public ConnectedApp {
            scopes = Copies.list(scopes);
        }
    }

    /** One record a connected app added or changed. */
    public record Change(String appName, String tool, String recordKind, Long recordId, String recordCode, String action,
                         Instant changedAt) {
    }

    /** Whether this user may connect Claude, and the address to paste. */
    public record Status(boolean available, String mcpUrl, List<ConnectedApp> apps, List<Change> recentChanges) {
        public Status {
            apps = Copies.list(apps);
            recentChanges = Copies.list(recentChanges);
        }
    }

    public Status status() {
        AppUser user = lookup.currentUser();
        List<ConnectedApp> apps = grants.findActiveByUser(user.getId()).stream().map(ConnectedAppsService::toApp).toList();
        List<Change> recent = changes.findByUserIdOrderByChangedAtDescIdDesc(user.getId(), PageRequest.of(0, CHANGES_SHOWN))
                .stream().map(ConnectedAppsService::toChange).toList();
        return new Status(access.allows(user), properties.mcpUrl(), apps, recent);
    }

    private static ConnectedApp toApp(OAuthGrant grant) {
        List<String> scopes = ConnectorScopes.SUPPORTED.stream()
                .filter(scope -> !ConnectorScopes.OFFLINE_ACCESS.equals(scope))
                .filter(grant.scopeSet()::contains).toList();
        return new ConnectedApp(grant.getId(), grant.getClient().getName(), scopes, grant.getCreatedAt(), grant.getLastUsedAt());
    }

    private static Change toChange(ConnectorChange change) {
        return new Change(change.getAppName(), change.getTool(), change.getRecordKind(), change.getRecordId(),
                change.getRecordCode(), change.getAction(), change.getChangedAt());
    }
}
