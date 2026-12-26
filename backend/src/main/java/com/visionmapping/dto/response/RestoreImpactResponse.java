package com.visionmapping.dto.response;

/**
 * V102 (FR-102-04, FR-102-08): what restoring a record would do, the
 * counterpart of {@link ArchiveImpactResponse}.
 *
 * @param comesBack     the record itself, what was archived with it, and the archived records above it
 * @param staysBelow    archived records under it that stay archived unless {@code includeBelow=true} is sent
 * @param archivedAlone archived records under it that the person archived on their own, or that went with one of
 *                      those; {@code includeBelow} does not bring them back either (BR-102-2)
 * @param staysInGroup  what was archived together with it, but stands elsewhere and stays archived
 * @param everythingBelow every record under it, archived or not: what Delete permanently would delete with it (FR-102-10)
 * @param ask           whether to ask the person about {@code staysBelow} before restoring (D-102-3)
 */
public record RestoreImpactResponse(ArchivedCounts comesBack, ArchivedCounts staysBelow, ArchivedCounts archivedAlone,
                                    ArchivedCounts staysInGroup, ArchivedCounts everythingBelow, boolean ask) {
}
