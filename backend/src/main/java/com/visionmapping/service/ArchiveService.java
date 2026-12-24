package com.visionmapping.service;

import com.visionmapping.dto.request.ArchiveRequests;
import com.visionmapping.dto.response.RestoreImpactResponse;
import com.visionmapping.dto.response.RestoreResultResponse;
import com.visionmapping.entity.enums.ArchivedKind;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.service.support.ArchiveRestorer;
import com.visionmapping.service.support.ArchivedRef;
import java.util.List;
import java.util.Objects;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V102 (FR-102-27 to FR-102-29): restore that answers with what came back, for
 * one record, several, or a whole group, and the undo of it. Everything in one
 * request is saved together or not at all (NFR-102-01).
 */
@Service
@Transactional
@RequiredArgsConstructor
public class ArchiveService {

    private final ArchiveRestorer restorer;

    public RestoreResultResponse restore(ArchiveRequests.Restore request) {
        List<ArchivedRef> records = Objects.requireNonNullElse(request.items(), List.<ArchiveRequests.Item>of()).stream()
                .map(item -> new ArchivedRef(item.kind(), item.id()))
                .toList();
        List<String> groups = Objects.requireNonNullElse(request.groups(), List.of());
        if (records.isEmpty() && groups.isEmpty()) {
            throw new BusinessRuleException("Choose what to restore.");
        }
        return restorer.restore(records, groups, request.includeBelow());
    }

    /** The same for one record, for the connector. */
    public RestoreResultResponse restoreRecord(ArchivedKind kind, Long id, boolean includeBelow) {
        return restorer.restore(kind, id, includeBelow);
    }

    @Transactional(readOnly = true)
    public RestoreImpactResponse restoreImpact(ArchivedKind kind, Long id) {
        return restorer.impact(kind, id);
    }

    @Nullable
    @Transactional(readOnly = true)
    public String groupOf(ArchivedKind kind, Long id) {
        return restorer.groupOf(kind, id);
    }

    public void restoreGroup(String group) {
        restorer.restore(List.of(), List.of(group), false);
    }

    public void undoRestore(ArchiveRequests.UndoRestore request) {
        restorer.archiveAgain(request.records());
    }
}
