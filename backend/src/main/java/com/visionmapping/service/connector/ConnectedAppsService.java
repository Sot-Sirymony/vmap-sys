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
    private final com.visionmapping.service.connector.mcp.McpPrompts prompts;

    /**
     * V73 (FR-73-32, FR-73-33): what Claude can reach, for the help page. The
     * plan itself, every other record kind, and what stays out of reach.
     */
    public record Coverage(List<String> plan, List<RecordKind> records, List<String> notReachable, List<String> resources,
                           List<String> prompts, List<GrowthSystem> growth) {
        public Coverage {
            plan = Copies.list(plan);
            records = Copies.list(records);
            notReachable = Copies.list(notReachable);
            resources = Copies.list(resources);
            prompts = Copies.list(prompts);
            growth = Copies.list(growth);
        }
    }

    /** V74 (FR-74-57): one growth system and each of its source requirements. */
    public record GrowthSystem(String name, List<GrowthRow> rows) {
        public GrowthSystem {
            rows = Copies.list(rows);
        }
    }

    /**
     * One source requirement: what Claude can do with it ("change", "read" or
     * "out"), through which kind, view or tool, and for "out" the reason.
     */
    public record GrowthRow(String source, String feature, String reach, String through, String reason) {
    }

    /** One source requirement as written: how Claude reaches it, as kind:, view:, tool: or out:. */
    private record Source(String source, String feature, String via) {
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
            "Obstacle conflict notes and who said a criticism: they name other people",
            "Permanent delete: nothing is ever deleted; Claude can archive instead",
            "Money for a dream and what steps cost: amounts stay in the app",
            "Your comments on dreams, goals and steps: they are private to you",
            "My situation, resume files and the comparison with a dream: they stay in the app",
            "The dream commitment pledge: it is a promise you make yourself",
            "Excel import: Claude brings in an outside plan through a preview you check instead",
            "Creating share links without your permission: it needs the share links box when you connect",
            "Weekly time check screen: not built in the app yet, so only hours already on tasks are read");

    /** V74 (FR-74-22 to 24, FR-74-54, FR-74-55), for the help page. */
    static final List<String> RESOURCES = List.of("vms://method", "vms://coaching-questions", "vms://review-questions",
            "vms://support-types", "vms://message-template", "vms://growth/six-chains", "vms://growth/profiles",
            "vms://growth/diligence", "vms://growth/session-path", "vms://growth/launch-stages", "vms://plan/{dream}",
            "vms://today", "vms://week");

    private static final List<Source> WISDOM = List.of(
            new Source("FR-01", "Proverbs chapter of the day", "view:daily_routine"),
            new Source("FR-02, 03", "Verse of the day and verse library", "kind:verse"),
            new Source("FR-04", "One action for today from the verse", "kind:daily_plan_parts"),
            new Source("FR-05", "Project vision with goals, steps and backup paths", "tool:update_step"),
            new Source("FR-06, 07", "Top three; rate right thing, quality, finished", "kind:top_three"),
            new Source("FR-08", "Character tracker", "kind:character_entry"),
            new Source("FR-09", "Relationship log", "kind:relationship_entry"),
            new Source("FR-10", "Evening reflection", "kind:daily_log"),
            new Source("FR-11", "Weekly summary", "view:weekly_summary"),
            new Source("FR-12", "Monthly review: verse patterns, vision, focus", "kind:monthly_check"),
            new Source("FR-13", "12-week dashboard", "view:growth_dashboard"));

    private static final List<Source> ACHIEVER = List.of(
            new Source("FR-01", "Profile assessment, every 90 days", "kind:profile_assessment"),
            new Source("FR-02, 03", "15 sessions with action steps", "kind:learning_module"),
            new Source("FR-04", "Dream, goals, steps, tasks", "tool:add_goal"),
            new Source("FR-05", "Weekly plan and tasks done %", "kind:week_plan"),
            new Source("FR-06, 07", "Missing skills and resources per goal", "kind:goal_gap"),
            new Source("FR-08", "Partner tracker", "tool:update_partner"),
            new Source("FR-09", "Setback log", "kind:setback"),
            new Source("FR-10", "Pitch template", "tool:draft_message"),
            new Source("FR-11", "Weekly passion check", "kind:passion_check"),
            new Source("FR-12, 13", "Weekly review and 12-week dashboard", "view:growth_dashboard"));

    private static final List<Source> CONVERSION = List.of(
            new Source("FR-01", "Vision statement", "tool:update_dream"),
            new Source("FR-02", "Goals and ordered steps", "tool:reorder"),
            new Source("FR-03", "Backup path on any step", "tool:update_step"),
            new Source("FR-04", "Six-chain full check, every 30 days", "kind:chain_full_check"),
            new Source("FR-05", "Chain-cutting plan", "kind:chain_plan"),
            new Source("FR-06", "Criticism log (with its own permission)", "kind:criticism_entry"),
            new Source("FR-07, 08", "Skill and resource gaps", "kind:goal_gap"),
            new Source("FR-09", "Next dream step first", "view:daily_routine"),
            new Source("FR-10", "Request template", "tool:draft_message"),
            new Source("FR-11", "Persistence log", "kind:setback"),
            new Source("FR-12", "Passion check", "kind:passion_check"),
            new Source("FR-13", "Weekly review", "view:weekly_summary"),
            new Source("FR-14", "Launch dashboard", "view:growth_dashboard"),
            new Source("FR-16", "Weekly time check", "view:time_check"));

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
        java.util.Map<String, McpCatalogKind> kinds = new java.util.HashMap<>();
        catalog.all().forEach(kind -> kinds.put(kind.name(), kind));
        List<GrowthSystem> growth = List.of(
                new GrowthSystem("Wisdom-based management", rows(WISDOM, kinds)),
                new GrowthSystem("Super-achiever management", rows(ACHIEVER, kinds)),
                new GrowthSystem("Dream conversion system", rows(CONVERSION, kinds)));
        List<String> promptNames = prompts.all().stream().map(com.visionmapping.service.connector.mcp.McpPrompts.Prompt::name).toList();
        return new Coverage(PLAN, records, NOT_REACHABLE, RESOURCES, promptNames, growth);
    }

    /** FR-74-57: built from the live catalogue, so a kind that loses its writes shows as read. */
    static List<GrowthRow> rows(List<Source> sources, java.util.Map<String, McpCatalogKind> kinds) {
        List<GrowthRow> rows = new java.util.ArrayList<>();
        for (Source source : sources) {
            String via = source.via();
            String name = via.substring(via.indexOf(':') + 1);
            String reach;
            String reason = null;
            if (via.startsWith("tool:")) {
                reach = "change";
            } else if (via.startsWith("view:")) {
                reach = "read";
            } else {
                McpCatalogKind kind = kinds.get(name);
                if (kind == null) {
                    reach = "out";
                    reason = "Not reachable from Claude yet";
                } else {
                    reach = kind.canAdd() || kind.canUpdate() || !kind.actions().isEmpty() ? "change" : "read";
                }
            }
            rows.add(new GrowthRow(source.source(), source.feature(), reach, name, reason));
        }
        return rows;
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
        // V74: the criticism log needs reflections, so it stops with them.
        return stopScopes(grantId, List.of(ConnectorScopes.REFLECTIONS, ConnectorScopes.CRITICISM));
    }

    /** V74 (FR-74-27): stop one connected app making share links, without disconnecting it. */
    @Transactional
    public ConnectedApp stopSharing(Long grantId) {
        return stopScopes(grantId, List.of(ConnectorScopes.SHARING));
    }

    /** V74 (FR-74-50): stop sharing the criticism log, keeping the other reflections. */
    @Transactional
    public ConnectedApp stopCriticism(Long grantId) {
        return stopScopes(grantId, List.of(ConnectorScopes.CRITICISM));
    }

    /** V150 (FR-150-03): stop sharing My situation and money with one connected app. */
    @Transactional
    public ConnectedApp stopSituation(Long grantId) {
        return stopScopes(grantId, List.of(ConnectorScopes.SITUATION));
    }

    private ConnectedApp stopScopes(Long grantId, List<String> scopes) {
        Long userId = lookup.userId();
        OAuthGrant grant = grants.findOwned(grantId, userId)
                .filter(OAuthGrant::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Connected app not found."));
        List<String> removed = scopes.stream().filter(grant.scopeSet()::contains).toList();
        if (!removed.isEmpty()) {
            removed.forEach(grant::removeScope);
            grants.save(grant);
            securityEvents.recordFor(userId, SecurityEventType.CONNECTOR_SCOPE_CHANGED, SecurityOutcome.SUCCESS,
                    String.join(", ", removed) + " removed");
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
