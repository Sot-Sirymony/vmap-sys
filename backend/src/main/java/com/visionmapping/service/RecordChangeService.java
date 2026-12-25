package com.visionmapping.service;

import com.visionmapping.dto.request.RecordChangeRequests;
import com.visionmapping.dto.response.RecordChangeResponse;
import com.visionmapping.service.change.RecordChanges;
import com.visionmapping.service.support.EntityLookup;
import com.visionmapping.service.support.UserCacheEvictor;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * V103 (FR-103-05, BR-103-2): changes up to 100 records, each saved on its own,
 * so one refusal does not stop the others. It holds no transaction itself.
 */
@Service
@RequiredArgsConstructor
public class RecordChangeService {

    private final RecordChanges changes;
    private final EntityLookup lookup;
    private final UserCacheEvictor cacheEvictor;

    public RecordChangeResponse apply(RecordChangeRequests.RecordChangeBatch request) {
        Long userId = lookup.userId();
        List<RecordChangeResponse.RecordResult> results = request.changes().stream()
                .map(change -> changes.apply(change, request, userId))
                .toList();
        cacheEvictor.evictAll(userId);
        return new RecordChangeResponse(results);
    }

    /** The last change first, so a step or goal ends as it was before the first. */
    public RecordChangeResponse undo(RecordChangeRequests.RecordUndo request) {
        Long userId = lookup.userId();
        List<RecordChangeResponse.RecordResult> results = new ArrayList<>(changes.undo(request.entries(), userId));
        cacheEvictor.evictAll(userId);
        return new RecordChangeResponse(results);
    }
}
