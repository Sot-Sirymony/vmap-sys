package com.visionmapping.service;

import com.visionmapping.dto.response.DreamClarityResponse;
import com.visionmapping.entity.Dream;
import com.visionmapping.service.support.EntityLookup;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V56 (FR-56-17, NFR-56-04, NFR-56-05): the clarity of one of the user's own
 * dreams. Rules only, no AI; another user's dream is not found (404).
 */
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class DreamClarityService {

    private final EntityLookup lookup;
    private final Clock personClock;

    public DreamClarityResponse clarity(Long dreamId) {
        Dream dream = lookup.dream(dreamId);
        List<DreamClarity.PartState> parts = DreamClarity.check(dream, LocalDate.now(personClock));
        return new DreamClarityResponse(dream.getId(), DreamClarity.clearCount(parts), DreamClarity.COUNTED_PARTS,
                parts.stream().map(part -> new DreamClarityResponse.Part(part.part().name(), part.state().name(), part.hint())).toList());
    }
}
