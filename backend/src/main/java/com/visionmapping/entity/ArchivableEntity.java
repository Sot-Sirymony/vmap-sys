package com.visionmapping.entity;

import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import lombok.Getter;
import org.jspecify.annotations.Nullable;

/**
 * V102 (FR-102-01): a record that can be archived together with others. The
 * mark names the group one archive action made; it is empty while the record
 * is active, and for records archived before V102.
 */
@Getter
@MappedSuperclass
public abstract class ArchivableEntity extends BaseAuditableEntity {

    @Nullable
    @Column(name = "archive_group", length = 80)
    private String archiveGroup;

    public abstract Long getId();

    public abstract boolean isArchived();

    /** The record joins the group of the action that archives it. Its owner calls this only when it was not archived. */
    protected void joinArchiveGroup(@Nullable String group) {
        archiveGroup = group;
    }

    /** A restored record belongs to no group. */
    protected void leaveArchiveGroup() {
        archiveGroup = null;
    }
}
