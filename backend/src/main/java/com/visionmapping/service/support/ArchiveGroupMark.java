package com.visionmapping.service.support;

import com.visionmapping.entity.ArchivableEntity;
import com.visionmapping.entity.enums.ArchivedKind;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * V102 (FR-102-01): the mark on records one action archived, such as
 * {@code GOAL:12:<32 hex digits>}. It names the record the person archived, so
 * Restore can tell that record (the whole group comes back) from one that only
 * went with it, and a record archived on its own from one that was taken along.
 */
public record ArchiveGroupMark(ArchivedRef root, String text) {

    /** What a mark looks like; also checked on marks a client sends back. */
    public static final String PATTERN = "(VISION_AREA|DREAM|GOAL|STEP|TASK|PARTNER):[1-9][0-9]{0,18}:[0-9a-f]{32}";

    /** A new mark for archiving this record. */
    static String newFor(ArchivableEntity root) {
        return ArchivedKind.of(root) + ":" + root.getId() + ":" + UUID.randomUUID().toString().replace("-", "");
    }

    @Nullable
    static ArchiveGroupMark of(ArchivableEntity entity) {
        String text = entity.getArchiveGroup();
        if (text == null) {
            return null;
        }
        String[] parts = text.split(":");
        return new ArchiveGroupMark(new ArchivedRef(ArchivedKind.valueOf(parts[0]), Long.valueOf(parts[1])), text);
    }
}
