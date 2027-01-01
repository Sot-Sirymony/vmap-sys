package com.visionmapping.service;

import com.visionmapping.dto.request.MilestoneRequest;
import com.visionmapping.dto.response.MilestoneResponse;
import com.visionmapping.entity.Milestone;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.MilestoneRepository;
import com.visionmapping.service.support.EntityLookup;
import java.time.LocalDate;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** FR-74: results reached on the way to a dream. */
@Service
@Transactional
@RequiredArgsConstructor
public class MilestoneService {

    private final EntityLookup lookup;
    private final MilestoneRepository milestoneRepository;

    @Transactional(readOnly = true)
    public List<MilestoneResponse> listForDream(Long dreamId) {
        lookup.dream(dreamId);
        return milestoneRepository.findByDream_IdAndUser_IdAndArchivedFalseOrderByAchievedOnDesc(dreamId, lookup.userId()).stream()
                .map(MilestoneService::toResponse)
                .toList();
    }

    /** V148 (FR-148-13): a milestone with whether it is archived, for the Claude connector. */
    public record Kept(Long id, Long dreamId, String title, LocalDate achievedOn, @Nullable String note, boolean archived) {
    }

    /** V148 (FR-148-13): a dream's milestones, newest first, with the archived ones when asked. */
    @Transactional(readOnly = true)
    public List<Kept> listKept(Long dreamId, boolean includeArchived) {
        lookup.dream(dreamId);
        return milestoneRepository.findByDream_IdAndUser_IdOrderByAchievedOnDesc(dreamId, lookup.userId()).stream()
                .filter(entity -> includeArchived || !entity.isArchived())
                .map(MilestoneService::toKept)
                .toList();
    }

    @Transactional(readOnly = true)
    public Kept getKept(Long id) {
        return toKept(own(id));
    }

    /** V148 (FR-148-12): a wrong title, day or note is corrected in place. The dream stays. */
    public Kept update(Long id, MilestoneRequest request) {
        Milestone entity = own(id);
        if (entity.isArchived()) {
            throw new BusinessRuleException("Restore this milestone before changing it.");
        }
        entity.setTitle(request.title());
        entity.setAchievedOn(request.achievedOn());
        entity.setNote(request.note() == null || request.note().isBlank() ? null : request.note());
        return toKept(entity);
    }

    public MilestoneResponse create(MilestoneRequest request) {
        Milestone entity = Milestone.builder()
                .user(lookup.currentUser())
                .dream(lookup.dream(request.dreamId()))
                .title(request.title())
                .achievedOn(request.achievedOn())
                .note(request.note())
                .build();
        return toResponse(milestoneRepository.save(entity));
    }

    public void archive(Long id) {
        own(id).setArchived(true);
    }

    /** V54 (FR-54-14): Undo after Remove. */
    public MilestoneResponse restore(Long id) {
        Milestone entity = own(id);
        entity.setArchived(false);
        return toResponse(entity);
    }

    private Milestone own(Long id) {
        return milestoneRepository.findById(id)
                .filter(entity -> entity.getUser().getId().equals(lookup.userId()))
                .orElseThrow(() -> new ResourceNotFoundException("Milestone not found: " + id));
    }

    private static Kept toKept(Milestone entity) {
        return new Kept(entity.getId(), entity.getDream().getId(), entity.getTitle(), entity.getAchievedOn(), entity.getNote(),
                entity.isArchived());
    }

    private static MilestoneResponse toResponse(Milestone entity) {
        return new MilestoneResponse(entity.getId(), entity.getDream().getId(), entity.getTitle(), entity.getAchievedOn(), entity.getNote());
    }
}
