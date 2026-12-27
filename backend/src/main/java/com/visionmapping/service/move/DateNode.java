package com.visionmapping.service.move;

import com.visionmapping.entity.enums.MoveKind;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.jspecify.annotations.Nullable;

/** One record of the plan with what a move needs to know about its dates. */
public final class DateNode {

    private final MoveKind kind;
    private final Long id;
    private final String title;
    private final @Nullable LocalDate start;
    private final @Nullable LocalDate end;
    private final boolean finished;
    private final boolean fixedSchedule;
    private @Nullable DateNode parent;
    private final List<DateNode> children = new ArrayList<>();

    public DateNode(MoveKind kind, Long id, String title, @Nullable LocalDate start, @Nullable LocalDate end,
                    boolean finished, boolean fixedSchedule) {
        this.kind = kind;
        this.id = id;
        this.title = title;
        this.start = start;
        this.end = end;
        this.finished = finished;
        this.fixedSchedule = fixedSchedule;
    }

    void addChild(DateNode child) {
        child.parent = this;
        children.add(child);
    }

    public MoveKind kind() {
        return kind;
    }

    public Long id() {
        return id;
    }

    public String title() {
        return title;
    }

    public @Nullable LocalDate start() {
        return start;
    }

    public @Nullable LocalDate end() {
        return end;
    }

    public boolean finished() {
        return finished;
    }

    /** FR-51: a dream or goal whose end date stands, whatever is under it. */
    public boolean fixedSchedule() {
        return fixedSchedule;
    }

    public @Nullable DateNode parent() {
        return parent;
    }

    public List<DateNode> children() {
        return List.copyOf(children);
    }

    /** Past its end date and not finished. */
    public boolean late(LocalDate today) {
        return !finished && end != null && end.isBefore(today);
    }
}
