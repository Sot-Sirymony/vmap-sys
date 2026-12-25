package com.visionmapping.service.connector;

import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.ConnectorPilotUser;
import com.visionmapping.entity.ConnectorSettings;
import com.visionmapping.entity.enums.ConnectorMode;
import com.visionmapping.entity.enums.UserRole;
import com.visionmapping.entity.enums.UserStatus;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.ConnectorPilotUserRepository;
import com.visionmapping.repository.ConnectorSettingsRepository;
import com.visionmapping.repository.OAuthGrantRepository;
import com.visionmapping.security.Permission;
import com.visionmapping.security.PermissionService;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.util.Copies;
import com.visionmapping.util.Plurals;
import java.time.Clock;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * V72 (FR-72-08, FR-72-09, Q-72-04): who may use the Claude connector, and
 * ending every connection of a user.
 *
 * <p>The mode is read from the database on every connector request, so
 * turning it off takes effect at once on every server, without a deploy
 * (NFR-72-08). In PILOT only the accounts on the pilot list, and Admins (so
 * they can try it first), may connect.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class ConnectorAccessService {

    static final String NOT_ALLOWED = "Only an admin can change the Claude connector settings.";

    private final ConnectorSettingsRepository settings;
    private final ConnectorPilotUserRepository pilots;
    private final OAuthGrantRepository grants;
    private final AppUserRepository users;
    private final PermissionService permissions;
    private final EntityLookup lookup;
    private final SecurityEventService securityEvents;
    private final ConnectorProperties properties;
    private final Clock clock;

    /** One person on the pilot list, for the admin page. */
    public record PilotUser(Long userId, String fullName, String email) {
    }

    /** The admin view of the settings. */
    public record AdminSettings(ConnectorMode mode, String mcpUrl, List<PilotUser> pilotUsers) {
        public AdminSettings {
            pilotUsers = Copies.list(pilotUsers);
        }
    }

    @Transactional(readOnly = true)
    public ConnectorMode mode() {
        return settings.findById(ConnectorSettings.SINGLE_ROW_ID).map(ConnectorSettings::getMode).orElse(ConnectorMode.PILOT);
    }

    /** May this account connect an app, and may its connected apps work? */
    @Transactional(readOnly = true)
    public boolean allows(AppUser user) {
        if (user == null || user.getStatus() != UserStatus.ACTIVE) {
            return false;
        }
        return switch (mode()) {
            case OFF -> false;
            case ALL -> true;
            case PILOT -> user.hasRole(UserRole.ADMIN) || pilots.existsById(user.getId());
        };
    }

    @Transactional(readOnly = true)
    public AdminSettings adminSettings() {
        permissions.requireAny(lookup.currentUser(), NOT_ALLOWED, Permission.MANAGE_ROLES, Permission.VIEW_SECURITY_LOG);
        return currentSettings();
    }

    public AdminSettings changeMode(ConnectorMode mode) {
        AppUser actor = permissions.require(lookup.currentUser(), Permission.MANAGE_ROLES, NOT_ALLOWED);
        ConnectorSettings row = settings.findById(ConnectorSettings.SINGLE_ROW_ID).orElseGet(() -> {
            ConnectorSettings created = new ConnectorSettings();
            created.setId(ConnectorSettings.SINGLE_ROW_ID);
            return created;
        });
        ConnectorMode before = row.getMode();
        row.setMode(mode);
        row.setUpdatedBy(actor.getId());
        settings.save(row);
        securityEvents.recordFor(actor.getId(), SecurityEventType.CONNECTOR_SETTINGS_CHANGED, SecurityOutcome.SUCCESS,
                "mode " + before + " -> " + mode);
        return currentSettings();
    }

    public AdminSettings addPilotUser(String email) {
        AppUser actor = permissions.require(lookup.currentUser(), Permission.MANAGE_ROLES, NOT_ALLOWED);
        String normalized = email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
        AppUser user = users.findByEmail(normalized)
                .orElseThrow(() -> new BusinessRuleException("No account uses that email address."));
        if (!pilots.existsById(user.getId())) {
            pilots.save(new ConnectorPilotUser(user.getId(), actor.getId()));
            securityEvents.recordFor(actor.getId(), SecurityEventType.CONNECTOR_SETTINGS_CHANGED, SecurityOutcome.SUCCESS,
                    "user", user.getId(), "added to the pilot");
        }
        return currentSettings();
    }

    public AdminSettings removePilotUser(Long userId) {
        AppUser actor = permissions.require(lookup.currentUser(), Permission.MANAGE_ROLES, NOT_ALLOWED);
        if (!pilots.existsById(userId)) {
            throw new ResourceNotFoundException("That account is not on the pilot list.");
        }
        pilots.deleteById(userId);
        securityEvents.recordFor(actor.getId(), SecurityEventType.CONNECTOR_SETTINGS_CHANGED, SecurityOutcome.SUCCESS,
                "user", userId, "removed from the pilot");
        return currentSettings();
    }

    /**
     * FR-72-08: ends every connection of the user, with the reason kept on
     * each. Joins the caller's transaction, so it ends with the sessions.
     */
    @Transactional(propagation = Propagation.REQUIRED)
    public int revokeAllForUser(Long userId, String reason) {
        Instant now = clock.instant();
        int ended = grants.revokeAllForUser(userId, fit(reason), now);
        if (ended > 0) {
            securityEvents.recordFor(userId, SecurityEventType.CONNECTOR_DISCONNECTED, SecurityOutcome.SUCCESS,
                    Plurals.count(ended, "connected app", "connected apps") + ": " + fit(reason));
        }
        return ended;
    }

    private AdminSettings currentSettings() {
        List<PilotUser> list = pilots.findAll().stream()
                .map(pilot -> users.findById(pilot.getUserId())
                        .map(user -> new PilotUser(user.getId(), user.getFullName(), user.getEmail())).orElse(null))
                .filter(java.util.Objects::nonNull)
                .sorted(Comparator.comparing(PilotUser::fullName, Comparator.nullsLast(String.CASE_INSENSITIVE_ORDER)))
                .toList();
        return new AdminSettings(mode(), properties.mcpUrl(), list);
    }

    /** Fits oauth_grants.revoked_reason (40). */
    private static String fit(String reason) {
        String text = reason == null ? "revoked" : reason;
        return text.length() <= 40 ? text : text.substring(0, 40);
    }
}
