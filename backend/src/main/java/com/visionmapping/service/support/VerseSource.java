package com.visionmapping.service.support;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import org.jspecify.annotations.Nullable;

/** V136 (FR-136-13): a fingerprint of the originals of a verse. */
public final class VerseSource {

    private VerseSource() {
    }

    public static String of(@Nullable String verseText, @Nullable String ownWords, @Nullable String whyMatters) {
        String joined = String.join("\u0000", clean(verseText), clean(ownWords), clean(whyMatters));
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(joined.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(exception);
        }
    }

    private static String clean(@Nullable String text) {
        return text == null ? "" : text.strip();
    }
}
