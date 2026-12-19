package com.visionmapping.service.connector;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.ConnectorChange;
import com.visionmapping.entity.OAuthGrant;
import com.visionmapping.repository.ConnectorChangeRepository;
import com.visionmapping.repository.OAuthGrantRepository;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.connector.mcp.ConnectorUndoService;
import com.visionmapping.service.connector.mcp.McpCatalog;
import com.visionmapping.service.connector.mcp.McpCatalogKind;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.util.Copies;
import java.time.Clock;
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
    private final Clock clock;
    private final McpCatalog catalog;
    private final SecurityEventService securityEvents;

    /**
     * V73 (FR-73-32, FR-73-33): what Claude can reach, for the help page. The
     * plan itself, every other record kind, and what stays out of reach.
     */
    public record Coverage(List<String> plan, List<RecordKind> records, List<String> notReachable) {
        public Coverage {
            plan = Copies.list(plan);
            records = Copies.list(records);
            notReachable = Copies.list(notReachable);
        }
    }

    /** One record kind: what Claude can do with it, and whether it is a private reflection. */
    public record RecordKind(String name, String label, String description, boolean reflection, boolean canAdd,
                             boolean canChange, boolean canArchive, List<String> actions) {
        public RecordKind {
            actions = Copies.list(actions);
        }
    }

    static final List<String> PLAN = List.of("vision area", "dream", "goal", "step", "task", "obstacle", "helper", "partner",
            "message", "review", "progress note", "today's focus", "timeline");
    /** AC-73-17: each part Claude never reaches, with the reason in plain words. */
    static final List<String> NOT_REACHABLE = List.of(
            "Account, sign-in and security settings: they protect your account, so only you change them",
            "Admin and coach pages: they show other people's data",
            "Settings: they change how the app works for you",
            "Criticism journal and obstacle conflict notes: they name other people",
            "Permanent delete: nothing is ever deleted; Claude can archive instead",
            "The dream commitment pledge: it is a promise you make yourself",
            "Excel import: it replaces many records at once and needs the app's import summary",
            "Report share links: who outside VMS sees your plan is decided in the app");

    /** One connected app. */
    public record ConnectedApp(Long id, String appName, List<String> scopes, Instant connectedAt, Instant lastUsedAt) {
        public ConnectedApp {
            scopes = Copies.list(scopes);
        }
    }

    /**
     * One record a connected app added or changed. V72.1 (FR-72.1-29): with its
     * id, and whether it can still be undone.
     */
    public record Change(Long id, String appName, String tool, String recordKind, Long recordId, String recordCode, String action,
                         Instant changedAt, boolean canUndo, Instant undoneAt, String batchId) {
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
                .stream().map(change -> toChange(change, clock.instant())).toList();
        return new Status(access.allows(user), properties.mcpUrl(), apps, recent);
    }

    /** FR-73-32: the coverage table, built from the live catalogue. */
    public Coverage coverage() {
        List<RecordKind> records = catalog.all().stream().map(ConnectedAppsService::toKind).toList();
        return new Coverage(PLAN, records, NOT_REACHABLE);
    }

    private static RecordKind toKind(McpCatalogKind kind) {
        List<String> actions = new java.util.ArrayList<>(kind.actions().keySet());
        actions.addAll(kind.views().keySet().stream().map(view -> "view " + view).toList());
        return new RecordKind(kind.name(), kind.label(), kind.description(), kind.reflection(), kind.canAdd(), kind.canUpdate(),
                kind.canArchive(), actions);
    }

    /**
     * FR-73-27: stop sharing private reflections with one connected app. It
     * keeps its other permissions; its next call can no longer reach them.
     */
    @Transactional
    public ConnectedApp stopReflections(Long grantId) {
        Long userId = lookup.userId();
        OAuthGrant grant = grants.findOwned(grantId, userId)
                .filter(OAuthGrant::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Connected app not found."));
        if (grant.scopeSet().contains(ConnectorScopes.REFLECTIONS)) {
            grant.removeScope(ConnectorScopes.REFLECTIONS);
            grants.save(grant);
            securityEvents.recordFor(userId, SecurityEventType.CONNECTOR_SCOPE_CHANGED, SecurityOutcome.SUCCESS,
                    "reflections removed");
        }
        return toApp(grant);
    }

    private static ConnectedApp toApp(OAuthGrant grant) {
        List<String> scopes = ConnectorScopes.SUPPORTED.stream()
                .filter(scope -> !ConnectorScopes.OFFLINE_ACCESS.equals(scope))
                .filter(grant.scopeSet()::contains).toList();
        return new ConnectedApp(grant.getId(), grant.getClient().getName(), scopes, grant.getCreatedAt(), grant.getLastUsedAt());
    }

    private static Change toChange(ConnectorChange change, Instant now) {
        return new Change(change.getId(), change.getAppName(), change.getTool(), change.getRecordKind(), change.getRecordId(),
                change.getRecordCode(), change.getAction(), change.getChangedAt(), ConnectorUndoService.canUndo(change, now),
                change.getUndoneAt(), change.getBatchId());
    }
}
