package com.visionmapping.entity;

import org.jspecify.annotations.Nullable;

/**
 * V107 (FR-107-14): a private entry that may remember the task it led to. The
 * task never points back (FR-107-15), so no reader of a plan sees the entry.
 */
public interface LeadsToTask {

    Long getId();

    @Nullable
    TaskItem getTask();

    void setTask(@Nullable TaskItem task);
}
