package com.visionmapping.service.support;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Base64;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

/**
 * Encrypts secrets kept in the database, such as the Claude API key, with
 * AES-256-GCM. The key is a SHA-256 of SETTINGS_ENCRYPTION_KEY, so a copy of
 * the database alone cannot reveal the secret.
 *
 * <p>V10 (SEC-04-03): outside the local and test profiles SETTINGS_ENCRYPTION_KEY
 * is required, at least 32 characters, and different from JWT_SECRET, so the
 * two secrets can be rotated independently. Locally a blank key still falls
 * back to the JWT secret, as before.
 *
 * <p>Values saved before V10 were sealed with a key derived from JWT_SECRET.
 * Decryption tries that legacy key when the current one fails, so the stored
 * Claude key keeps working after the new variable is set; it is sealed with the
 * new key the next time an admin saves it. New values always use the new key.
 *
 * <p>V10 (SEC-04-04): to rotate the key without losing anything, set the old
 * value as SETTINGS_ENCRYPTION_KEY_PREVIOUS and the new one as
 * SETTINGS_ENCRYPTION_KEY. Values still open with the previous key, and
 * {@link SecretResealJob} re-seals them with the new key at start-up; after
 * that the previous key can be removed (docs/SECURITY.md, "Rotating secrets").
 */
@Slf4j
@Component
public class SecretCipher {

    private static final String PREFIX = "v1:";
    private static final int IV_BYTES = 12;
    private static final int TAG_BITS = 128;
    private static final int MIN_KEY_LENGTH = 32;
    private static final Set<String> PROFILES_ALLOWING_FALLBACK = Set.of("local", "test");

    private final SecretKeySpec key;
    /** SEC-04-04: the key before the last rotation, while values are re-sealed. */
    @Nullable
    private final SecretKeySpec previousKey;
    /** Null when the current key already is the JWT-derived one. */
    @Nullable
    private final SecretKeySpec legacyKey;
    private final SecureRandom secureRandom = new SecureRandom();

    @Autowired
    public SecretCipher(@Value("${app.security.settings-encryption-key:}") String settingsKey,
                        @Value("${app.security.settings-encryption-key-previous:}") String previousSettingsKey,
                        @Value("${app.security.jwt-secret}") String jwtSecret,
                        Environment environment) {
        this(settingsKey, previousSettingsKey, jwtSecret, allowsFallback(environment));
    }

    /** For tests: the profile rules of the given environment, no previous key. */
    public SecretCipher(String settingsKey, String jwtSecret, Environment environment) {
        this(settingsKey, null, jwtSecret, allowsFallback(environment));
    }

    /** For tests: behaves like the local profile. */
    public SecretCipher(String settingsKey, String jwtSecret) {
        this(settingsKey, null, jwtSecret, true);
    }

    /** For tests: behaves like the local profile, with a previous key (SEC-04-04). */
    public SecretCipher(String settingsKey, @Nullable String previousSettingsKey, String jwtSecret) {
        this(settingsKey, previousSettingsKey, jwtSecret, true);
    }

    private SecretCipher(@Nullable String settingsKey, @Nullable String previousSettingsKey, @Nullable String jwtSecret,
                         boolean allowFallback) {
        boolean hasSettingsKey = settingsKey != null && !settingsKey.isBlank();
        if (!allowFallback) {
            validateForProduction(settingsKey, jwtSecret);
        }
        if (!hasSettingsKey) {
            log.info("SETTINGS_ENCRYPTION_KEY is not set; stored secrets are encrypted with a key derived from JWT_SECRET.");
        }
        this.key = derive(hasSettingsKey ? settingsKey : jwtSecret);
        this.legacyKey = hasSettingsKey && jwtSecret != null && !jwtSecret.isBlank() ? derive(jwtSecret) : null;
        boolean hasPrevious = previousSettingsKey != null && !previousSettingsKey.isBlank();
        if (hasPrevious && previousSettingsKey.equals(settingsKey)) {
            throw new IllegalStateException("SETTINGS_ENCRYPTION_KEY_PREVIOUS must differ from SETTINGS_ENCRYPTION_KEY.");
        }
        this.previousKey = hasPrevious ? derive(previousSettingsKey) : null;
        if (hasPrevious) {
            log.info("SETTINGS_ENCRYPTION_KEY_PREVIOUS is set: stored secrets sealed with it are re-sealed at start-up.");
        }
    }

    private static boolean allowsFallback(Environment environment) {
        return Arrays.stream(environment.getActiveProfiles()).anyMatch(PROFILES_ALLOWING_FALLBACK::contains);
    }

    private static void validateForProduction(@Nullable String settingsKey, String jwtSecret) {
        if (settingsKey == null || settingsKey.isBlank()) {
            throw new IllegalStateException(
                    "SETTINGS_ENCRYPTION_KEY must be set outside the local/test profiles (SEC-04-03).");
        }
        if (settingsKey.length() < MIN_KEY_LENGTH) {
            throw new IllegalStateException(
                    "SETTINGS_ENCRYPTION_KEY must be at least " + MIN_KEY_LENGTH + " characters long.");
        }
        if (settingsKey.equals(jwtSecret)) {
            throw new IllegalStateException(
                    "SETTINGS_ENCRYPTION_KEY must be different from JWT_SECRET, so each can be rotated on its own.");
        }
    }

    private static SecretKeySpec derive(String source) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(source.getBytes(StandardCharsets.UTF_8));
            return new SecretKeySpec(digest, "AES");
        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException("SHA-256 is not available", exception);
        }
    }

    public String encrypt(String plain) {
        Objects.requireNonNull(plain, "plain");
        return PREFIX + Base64.getEncoder().encodeToString(encryptBytes(plain.getBytes(StandardCharsets.UTF_8)));
    }

    /** V134 (NFR-134-01): the same sealing for a file: 12 bytes of IV, then the sealed content with its tag. */
    public byte[] encryptBytes(byte[] plain) {
        Objects.requireNonNull(plain, "plain");
        try {
            byte[] iv = new byte[IV_BYTES];
            secureRandom.nextBytes(iv);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, key, new GCMParameterSpec(TAG_BITS, iv));
            byte[] sealed = cipher.doFinal(plain);
            return ByteBuffer.allocate(iv.length + sealed.length).put(iv).put(sealed).array();
        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException("Unable to encrypt a secret", exception);
        }
    }

    /** Empty when there is no value, or it was sealed with another key, or it is damaged (Item 55). */
    public Optional<String> decrypt(@Nullable String sealed) {
        return unpack(sealed).flatMap(this::decryptBytes).map(plain -> new String(plain, StandardCharsets.UTF_8));
    }

    /** V134 (NFR-134-01): the content of a sealed file, with the current, the previous or the legacy key. */
    public Optional<byte[]> decryptBytes(byte[] sealed) {
        return java.util.stream.Stream.of(key, previousKey, legacyKey).filter(Objects::nonNull)
                .map(candidate -> decryptWith(candidate, sealed)).flatMap(Optional::stream).findFirst();
    }

    /**
     * SEC-04-04: the value sealed again with the current key, or empty when it
     * already uses the current key, is empty, or cannot be opened at all.
     */
    public Optional<String> reseal(@Nullable String sealed) {
        return unpack(sealed).flatMap(this::resealBytes).map(fresh -> PREFIX + Base64.getEncoder().encodeToString(fresh));
    }

    /** V134 (NFR-134-01): the same for the content of a file. */
    public Optional<byte[]> resealBytes(byte[] sealed) {
        return decryptWith(key, sealed).isPresent() ? Optional.empty() : decryptBytes(sealed).map(this::encryptBytes);
    }

    private static Optional<byte[]> unpack(@Nullable String sealed) {
        if (sealed == null || !sealed.startsWith(PREFIX)) {
            return Optional.empty();
        }
        try {
            return Optional.of(Base64.getDecoder().decode(sealed.substring(PREFIX.length())));
        } catch (IllegalArgumentException exception) {
            return Optional.empty();
        }
    }

    private static Optional<byte[]> decryptWith(SecretKeySpec candidate, byte[] all) {
        if (all.length < IV_BYTES + TAG_BITS / 8) {
            return Optional.empty();
        }
        try {
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, candidate, new GCMParameterSpec(TAG_BITS, all, 0, IV_BYTES));
            return Optional.of(cipher.doFinal(all, IV_BYTES, all.length - IV_BYTES));
        } catch (GeneralSecurityException | RuntimeException exception) {
            // Some providers wrap a failed tag check in a runtime exception.
            return Optional.empty();
        }
    }
}
