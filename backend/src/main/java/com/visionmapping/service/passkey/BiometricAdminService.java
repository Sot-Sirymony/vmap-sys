package com.visionmapping.service.passkey;

import com.visionmapping.entity.AppUser;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.repository.UserPasskeyRepository;
import com.visionmapping.util.UserScope;
import com.visionmapping.security.audit.SecurityEventService;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.security.audit.SecurityOutcome;
import com.visionmapping.security.Permission;
import com.visionmapping.service.AuthSessionService;
import com.visionmapping.service.notice.AccountNotice;
import com.visionmapping.service.notice.AccountNotices;
import com.visionmapping.security.PermissionService;
import com.visionmapping.service.stepup.StepUpAction;
import com.visionmapping.service.stepup.StepUpService;
import com.visionmapping.util.Plurals;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V91 (BRD 91.0.0, FR-91-36, FR-91-37, BR-91-5): admin help. A role with
 * "Reset two-step sign-in" sees how many devices a person has (never which)
 * and can remove them all, with a reason and a fresh code. The person's
 * sessions end and they get an email. No admin can add, use or read a device.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class BiometricAdminService {

    static final String SESSION_REASON = "BIOMETRIC_REMOVED_BY_ADMIN";

    private final UserScope userScope;
    private final AppUserRepository users;
    private final UserPasskeyRepository passkeys;
    private final AuthSessionService authSessionService;
    private final StepUpService stepUpService;
    private final SecurityEventService securityEvents;
    private final AccountNotices accountNotices;
    private final PermissionService permissions;

    /** FR-91-36: saved devices per person. */
    @Transactional(readOnly = true)
    public Map<Long, Long> deviceCounts(List<Long> userIds) {
        Map<Long, Long> counts = new HashMap<>();
        if (!userIds.isEmpty()) {
            passkeys.countByUserIds(userIds).forEach(row -> counts.put((Long) row[0], (Long) row[1]));
        }
        return counts;
    }

    /** FR-91-36: the people with a device, so the admin page also lists participants who have one. */
    @Transactional(readOnly = true)
    public List<Long> peopleWithDevices() {
        return passkeys.findUserIdsWithDevices();
    }

    /** FR-91-37: removes all of another person's devices and ends their sessions. */
    public void removeAll(Long userId, String reason) {
        AppUser admin = userScope.currentUser();
        permissions.require(admin, Permission.RESET_TWO_FACTOR, "Only admins can remove another person's fingerprint or face devices.");
        if (admin.getId().equals(userId)) {
            throw new BusinessRuleException("Remove your own devices in Settings, Security.");
        }
        AppUser person = users.findById(userId).orElseThrow(() -> new ResourceNotFoundException("Person not found."));
        if (passkeys.countByUser_Id(userId) == 0) {
            throw new BusinessRuleException("This person has no fingerprint or face devices.");
        }
        stepUpService.requireFromRequest(StepUpAction.ADMIN_BIOMETRIC_REMOVE);
        int removed = removeDevices(person, reason);
        authSessionService.endAllSessions(userId, SESSION_REASON);
        log(userId, removed, reason);
    }

    /**
     * FR-91-37: called by a two-step sign-in reset, which already checked the admin's permission and code and
     * ends the person's sessions. Returns how many devices were removed.
     */
    public int removeAfterTwoFactorReset(AppUser person, @Nullable String reason) {
        int removed = removeDevices(person, reason);
        if (removed > 0) {
            log(person.getId(), removed, "two-step sign-in reset" + (reason == null || reason.isBlank() ? "" : ": " + reason.trim()));
        }
        return removed;
    }

    private int removeDevices(AppUser person, @Nullable String reason) {
        int removed = passkeys.deleteAllForUser(person.getId());
        if (removed > 0) {
            accountNotices.changed(AccountNotice.Kind.BIOMETRIC_DEVICES_REMOVED_BY_ADMIN, person, null, String.valueOf(removed));
        }
        return removed;
    }

    private void log(Long userId, int removed, @Nullable String reason) {
        String why = reason == null ? "" : reason.trim();
        String detail = Plurals.count(removed, "device", "devices") + (why.isEmpty() ? "" : ": " + why);
        securityEvents.record(SecurityEventType.BIOMETRIC_DEVICE_REMOVED_BY_ADMIN, SecurityOutcome.SUCCESS, "user", userId,
                detail.length() > 200 ? detail.substring(0, 200) : detail);
    }
}
