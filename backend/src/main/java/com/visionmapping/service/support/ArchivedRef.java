package com.visionmapping.service.support;

import com.visionmapping.entity.ArchivableEntity;
import com.visionmapping.entity.enums.ArchivedKind;

/** V102: points at one record that can be archived with others. */
public record ArchivedRef(ArchivedKind kind, Long id) {

    static ArchivedRef of(ArchivableEntity entity) {
        return new ArchivedRef(ArchivedKind.of(entity), entity.getId());
    }
}
