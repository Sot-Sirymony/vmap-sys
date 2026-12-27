package com.visionmapping.excel;

import java.util.function.Consumer;
import org.jspecify.annotations.Nullable;

/**
 * V108 (FR-108-31, FR-108-32): one row of the workbook that has a place in the
 * plan. It is either a record that is there already ({@code id} is set from the
 * start) or one to add, whose id is known once {@link #write()} has run. Rows
 * below it hold on to this object, so they go under the right record either way.
 */
final class ImportRow {

    private final boolean alreadyThere;
    private final Consumer<ImportRow> writer;
    private @Nullable Long id;

    private ImportRow(@Nullable Long id, Consumer<ImportRow> writer) {
        this.id = id;
        this.alreadyThere = id != null;
        this.writer = writer;
    }

    static ImportRow there(Long id) {
        return new ImportRow(id, row -> { });
    }

    static ImportRow toAdd(Consumer<ImportRow> writer) {
        return new ImportRow(null, writer);
    }

    boolean alreadyThere() {
        return alreadyThere;
    }

    void write() {
        writer.accept(this);
    }

    void added(Long newId) {
        this.id = newId;
    }

    long id() {
        if (id == null) {
            throw new IllegalStateException("This row is not in the plan yet");
        }
        return id;
    }

    /** For the checks before anything is written: any valid id does. */
    long idToCheck() {
        return id == null ? 1L : id;
    }

    /** Names this record among the ones already there; a new one has nothing below it yet. */
    String place() {
        return alreadyThere ? String.valueOf(id) : "new";
    }
}
