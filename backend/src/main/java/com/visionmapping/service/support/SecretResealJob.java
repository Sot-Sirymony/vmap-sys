package com.visionmapping.service.support;

import com.visionmapping.entity.AiSettings;
import com.visionmapping.entity.BibleSettings;
import com.visionmapping.entity.SituationFileContent;
import com.visionmapping.entity.UserTwoFactor;
import com.visionmapping.repository.AiSettingsRepository;
import com.visionmapping.repository.BibleSettingsRepository;
import com.visionmapping.repository.SituationFileContentRepository;
import com.visionmapping.repository.UserTwoFactorRepository;
import java.util.function.Consumer;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * V10 (SEC-04-04): after a rotation of SETTINGS_ENCRYPTION_KEY, re-seals every
 * stored secret that still opens only with an older key (the previous key, or
 * the pre-V10 JWT-derived key) with the current one. Runs once at start-up and
 * logs how many values it changed, so the operator knows when
 * SETTINGS_ENCRYPTION_KEY_PREVIOUS can be removed.
 *
 * <p>Covers the Claude API key, the YouVersion app key, authenticator secrets (current and pending) and, since V134, kept files.
 * Google sign-in attempts are left out: they last 10 minutes.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class SecretResealJob {

    private final SecretCipher cipher;
    private final AiSettingsRepository aiSettingsRepository;
    private final BibleSettingsRepository bibleSettingsRepository;
    private final UserTwoFactorRepository userTwoFactorRepository;
    private final SituationFileContentRepository fileContents;

    @EventListener(ApplicationReadyEvent.class)
    public void onStartup() {
        try {
            int changed = resealAll();
            if (changed > 0) {
                log.info("Re-sealed {} stored secrets with the current SETTINGS_ENCRYPTION_KEY", changed);
            }
        } catch (RuntimeException exception) {
            // Old values still open with the previous key; the next start tries again.
            log.error("Could not re-seal stored secrets with the current key", exception);
        }
    }

    /**
     * V134: every changed record is saved by itself. Start-up calls this method from inside the class, where no
     * transaction is open, so a change that is only set on the record would be counted but never written.
     *
     * @return how many values were sealed again
     */
    public int resealAll() {
        int changed = 0;
        for (AiSettings settings : aiSettingsRepository.findAll()) {
            int fresh = reseal(settings.getApiKeyEncrypted(), settings::setApiKeyEncrypted);
            if (fresh > 0) {
                aiSettingsRepository.save(settings);
            }
            changed += fresh;
        }
        for (BibleSettings settings : bibleSettingsRepository.findAll()) {
            int fresh = reseal(settings.getAppKeyEncrypted(), settings::setAppKeyEncrypted);
            if (fresh > 0) {
                bibleSettingsRepository.save(settings);
            }
            changed += fresh;
        }
        for (UserTwoFactor settings : userTwoFactorRepository.findAll()) {
            int fresh = reseal(settings.getTotpSecret(), settings::setTotpSecret)
                    + reseal(settings.getPendingTotpSecret(), settings::setPendingTotpSecret);
            if (fresh > 0) {
                userTwoFactorRepository.save(settings);
            }
            changed += fresh;
        }
        return changed + resealFiles();
    }

    /** NFR-134-01: one file in memory at a time. */
    private int resealFiles() {
        int changed = 0;
        for (Long id : fileContents.allIds()) {
            SituationFileContent content = fileContents.findById(id).orElse(null);
            byte[] fresh = content == null ? null : cipher.resealBytes(content.getSealed()).orElse(null);
            if (fresh != null) {
                content.setSealed(fresh);
                fileContents.save(content);
                changed++;
            }
        }
        return changed;
    }

    private int reseal(String sealed, Consumer<String> store) {
        return cipher.reseal(sealed).map(fresh -> {
            store.accept(fresh);
            return 1;
        }).orElse(0);
    }
}
