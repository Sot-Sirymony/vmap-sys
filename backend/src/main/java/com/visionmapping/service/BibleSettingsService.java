package com.visionmapping.service;

import com.visionmapping.dto.request.BibleKeyRequest;
import com.visionmapping.dto.request.BibleSettingsRequest;
import com.visionmapping.dto.response.BibleSettingsResponse;
import com.visionmapping.entity.BibleSettings;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.BibleSettingsRepository;
import com.visionmapping.security.Permission;
import com.visionmapping.security.audit.SecurityAudit;
import com.visionmapping.security.audit.SecurityEventType;
import com.visionmapping.service.stepup.StepUpAction;
import com.visionmapping.service.stepup.StepUpService;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.security.PermissionService;
import com.visionmapping.service.support.SecretCipher;
import com.visionmapping.service.support.YouVersionKeyChecker;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V140 (BRD 140, section 6.1): the YouVersion app key an admin saves, replaces, removes and tests without a redeploy.
 * A saved key wins over {@code YOUVERSION_APP_KEY}. It uses the permission of the other keys ("Manage AI settings").
 */
@Service
@Transactional
@RequiredArgsConstructor
public class BibleSettingsService {

    private final EntityLookup lookup;
    private final StepUpService stepUpService;
    private final BibleSettingsRepository repository;
    private final SecretCipher cipher;
    private final YouVersionKeyChecker keyChecker;
    private final Clock clock;
    private final PermissionService permissions;

    @Value("${app.youversion.app-key:}")
    @Nullable
    private String environmentKey;

    @Transactional(readOnly = true)
    public BibleSettingsResponse get() {
        requireAdmin();
        return toResponse(settings());
    }

    @SecurityAudit(value = SecurityEventType.BIBLE_SETTINGS_CHANGED)
    public BibleSettingsResponse update(BibleSettingsRequest request) {
        requireAdmin();
        BibleSettings settings = settings();
        if (request.khmerVersionId() != settings.getKhmerVersionId()) {
            settings.setKhmerVersionId(request.khmerVersionId());
            // Another version has not been tested, so it is not shown to anyone yet.
            settings.setUseForKhmer(false);
            clearTest(settings);
        }
        if (request.useForKhmer() != null) {
            if (request.useForKhmer() && !Boolean.TRUE.equals(settings.getLastTestOk())) {
                throw new BusinessRuleException("Test the connection before you turn this on.");
            }
            settings.setUseForKhmer(request.useForKhmer());
        }
        return toResponse(settings);
    }

    /** FR-140-04: a fresh "Verify it's you" code for the admin, every time. */
    @SecurityAudit(value = SecurityEventType.BIBLE_KEY_CHANGED)
    public BibleSettingsResponse saveKey(BibleKeyRequest request) {
        requireAdmin();
        String key = request.appKey().trim();
        // It goes into a request header, so only visible characters.
        if (!key.chars().allMatch(character -> character > ' ' && character < 127)) {
            throw new BusinessRuleException("That does not look like a YouVersion app key.");
        }
        stepUpService.requireFromRequest(StepUpAction.ADMIN_BIBLE_KEY);
        BibleSettings settings = settings();
        settings.setAppKeyEncrypted(cipher.encrypt(key));
        settings.setAppKeyLast4(key.substring(key.length() - 4));
        changedKey(settings);
        return toResponse(settings);
    }

    @SecurityAudit(value = SecurityEventType.BIBLE_KEY_REMOVED)
    public BibleSettingsResponse removeKey() {
        requireAdmin();
        stepUpService.requireFromRequest(StepUpAction.ADMIN_BIBLE_KEY);
        BibleSettings settings = settings();
        settings.setAppKeyEncrypted(null);
        settings.setAppKeyLast4(null);
        changedKey(settings);
        if (key(settings) == null) {
            settings.setUseForKhmer(false);
        }
        return toResponse(settings);
    }

    /** What the Daily Log needs to read Khmer. Never send the key to a client. */
    public record KhmerConnection(String appKey, int versionId) {
        @Override
        public String toString() {
            return "KhmerConnection[versionId=" + versionId + "]";
        }
    }

    /** V140 (FR-140-13): empty while the switch is off or there is no key. */
    @Transactional(readOnly = true)
    public Optional<KhmerConnection> khmerConnection() {
        BibleSettings settings = settings();
        String key = settings.isUseForKhmer() ? key(settings) : null;
        return key == null ? Optional.empty() : Optional.of(new KhmerConnection(key, settings.getKhmerVersionId()));
    }

    public BibleSettingsResponse test() {
        requireAdmin();
        BibleSettings settings = settings();
        String key = key(settings);
        YouVersionKeyChecker.Result result = key == null
                ? new YouVersionKeyChecker.Result(false, "There is no app key to test.")
                : keyChecker.check(key, settings.getKhmerVersionId());
        settings.setLastTestAt(Instant.now(clock));
        settings.setLastTestOk(result.ok());
        settings.setLastTestMessage(result.message());
        return toResponse(settings);
    }

    private void changedKey(BibleSettings settings) {
        settings.setAppKeyUpdatedAt(Instant.now(clock));
        settings.setAppKeyUpdatedBy(lookup.currentUser());
        clearTest(settings);
    }

    @Nullable
    private String key(BibleSettings settings) {
        if (settings.getAppKeyEncrypted() != null) {
            return cipher.decrypt(settings.getAppKeyEncrypted()).orElse(null);
        }
        return environmentKey == null || environmentKey.isBlank() ? null : environmentKey.trim();
    }

    private BibleSettingsResponse toResponse(BibleSettings settings) {
        boolean saved = settings.getAppKeyEncrypted() != null;
        String server = environmentKey == null ? "" : environmentKey.trim();
        String source;
        String last4;
        if (saved) {
            source = "DATABASE";
            last4 = settings.getAppKeyLast4();
        } else if (server.isEmpty()) {
            source = "NONE";
            last4 = null;
        } else {
            source = "ENVIRONMENT";
            last4 = server.substring(Math.max(0, server.length() - 4));
        }
        return new BibleSettingsResponse(source, !saved || cipher.decrypt(settings.getAppKeyEncrypted()).isPresent(),
                last4, settings.getAppKeyUpdatedAt(),
                settings.getAppKeyUpdatedBy() == null ? null : settings.getAppKeyUpdatedBy().getFullName(),
                settings.getKhmerVersionId(), settings.isUseForKhmer(), settings.getLastTestAt(), settings.getLastTestOk(),
                settings.getLastTestMessage());
    }

    private static void clearTest(BibleSettings settings) {
        settings.setLastTestAt(null);
        settings.setLastTestOk(null);
        settings.setLastTestMessage(null);
    }

    private BibleSettings settings() {
        return repository.findById(BibleSettings.SINGLE_ROW_ID)
                .orElseThrow(() -> new IllegalStateException("The bible_settings row is missing; migration V204 adds it."));
    }

    private void requireAdmin() {
        permissions.require(lookup.currentUser(), Permission.MANAGE_AI_SETTINGS,
                "Only an administrator can change Bible settings.");
    }
}
