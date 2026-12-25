package com.visionmapping.entity;

import org.jspecify.annotations.Nullable;
import com.visionmapping.entity.enums.ArchivedKind;
import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import lombok.Getter;
import org.jspecify.annotations.Nullable;

/**
 * V102.1: a plan record that can be hidden from view. It stores only its own
 * setting; whether it is out of view also depends on everything above it
 * (BR-102.1-3). This class is the one place that works that out.
 */
@MappedSuperclass
public abstract class HideableEntity extends ArchivableEntity {

    /**
     * Never written by an entity update: only the visibility query changes it, so
     * hiding leaves the record's updated time alone (BR-102.1-2) and a parent
     * never writes a child (BR-102.1-4).
     */
    @Getter
    @Column(nullable = false, updatable = false)
    private boolean hidden;

    public abstract ArchivedKind hideableKind();

    public abstract String getCode();

    /** The name a person knows the record by. */
    public abstract String visibleName();

    /** The record directly above, or null for a vision area. */
    @Nullable
    public abstract HideableEntity visibilityParent();

    /** The highest hidden record, this one included, or null when this one is in view. */
    @Nullable
    public HideableEntity hiddenBy() {
        HideableEntity parent = visibilityParent();
        HideableEntity above = parent == null ? null : parent.hiddenBy();
        if (above != null) {
            return above;
        }
        return isHidden() ? this : null;
    }

    public boolean isOutOfView() {
        return hiddenBy() != null;
    }

    public boolean isInView() {
        return !isOutOfView();
    }

    /** The records that are in view, in the order given. */
    public static <T extends HideableEntity> java.util.List<T> inView(java.util.Collection<T> records) {
        return records.stream().filter(HideableEntity::isInView).toList();
    }

    /** FR-102.1-13: a new copy starts with the own setting of the record it was made from. */
    public void copyVisibilityFrom(HideableEntity original) {
        hidden = original.isHidden();
    }
}
