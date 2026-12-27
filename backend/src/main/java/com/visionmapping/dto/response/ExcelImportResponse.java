package com.visionmapping.dto.response;

import java.time.Instant;

/**
 * V108 (FR-108-33): an import of the last 7 days that can still be undone.
 * {@code addedSince} counts what was put under its records afterwards, which
 * an undo would archive too.
 */
public record ExcelImportResponse(Long id, String fileName, Instant importedAt, Instant undoUntil, int records, int addedSince) {
}
