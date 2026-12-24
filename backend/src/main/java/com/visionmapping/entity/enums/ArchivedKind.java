package com.visionmapping.entity.enums;

import com.visionmapping.entity.ArchivableEntity;
import com.visionmapping.entity.Dream;
import com.visionmapping.entity.Goal;
import com.visionmapping.entity.Partner;
import com.visionmapping.entity.TaskItem;
import com.visionmapping.entity.VisionArea;
import com.visionmapping.entity.VisionStep;

/** V102: the kinds of record that are archived and restored together. */
public enum ArchivedKind {
    VISION_AREA, DREAM, GOAL, STEP, TASK, PARTNER;

    public static ArchivedKind of(ArchivableEntity entity) {
        // instanceof, not getClass(): a lazily loaded parent is a subclass made by Hibernate.
        if (entity instanceof VisionArea) {
            return VISION_AREA;
        } else if (entity instanceof Dream) {
            return DREAM;
        } else if (entity instanceof Goal) {
            return GOAL;
        } else if (entity instanceof VisionStep) {
            return STEP;
        } else if (entity instanceof TaskItem) {
            return TASK;
        } else if (entity instanceof Partner) {
            return PARTNER;
        }
        throw new IllegalArgumentException("Not a record that is archived with others: " + entity.getClass());
    }
}
