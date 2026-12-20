package com.visionmapping.service.connector.mcp;

import java.util.Locale;
import org.jspecify.annotations.Nullable;

/**
 * V72.1: the kinds of record Claude can change, as stored in
 * {@code connector_changes.record_kind} (at most 10 letters).
 */
public enum McpKind {
    AREA("vision area", "VA-", "/vision-areas", false),
    DREAM("dream", "D-", "/dreams/", true),
    GOAL("goal", "G-", "/goals/", true),
    STEP("step", "S-", "/steps/", true),
    TASK("task", "T-", "/tasks/", true),
    OBSTACLE("obstacle", null, "/obstacles", false),
    HELPER("helper", "H-", "/helpers", false),
    PARTNER("partner", "P-", "/partners/", true),
    MESSAGE("message", null, "/communication", false),
    REVIEW("review", null, "/reviews", false),
    PROGRESS("progress note", null, "/tasks", false);

    private final String label;
    private final String prefix;
    private final String path;
    private final boolean pathTakesId;

    McpKind(String label, @Nullable String prefix, String path, boolean pathTakesId) {
        this.label = label;
        this.prefix = prefix;
        this.path = path;
        this.pathTakesId = pathTakesId;
    }

    public String label() {
        return label;
    }

    @Nullable
    public String prefix() {
        return prefix;
    }

    /** The app page for one record, after the frontend address. */
    public String path(Long id) {
        return pathTakesId ? path + id : path;
    }

    /** The kind a code belongs to, from its prefix, such as G- for a goal. */
    @Nullable
    public static McpKind ofCode(String code) {
        String upper = code.strip().toUpperCase(Locale.ROOT);
        for (McpKind kind : values()) {
            if (kind.prefix != null && upper.startsWith(kind.prefix)) {
                return kind;
            }
        }
        return null;
    }

    /** A kind from a word Claude sends, such as "goal" or "vision_area". */
    public static McpKind parse(String word) {
        String upper = word.strip().toUpperCase(Locale.ROOT).replace(' ', '_');
        if ("VISION_AREA".equals(upper)) {
            return AREA;
        }
        try {
            return valueOf(upper);
        } catch (IllegalArgumentException unknown) {
            throw new McpToolException("Unknown kind \"" + word + "\".");
        }
    }
}
