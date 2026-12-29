package com.visionmapping.service;

import com.visionmapping.dto.request.PlanCommentRequest;
import com.visionmapping.dto.response.PlanCommentResponse;
import com.visionmapping.entity.PlanComment;
import com.visionmapping.entity.enums.PlanCommentPlace;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.repository.PlanCommentRepository;
import com.visionmapping.service.support.EntityLookup;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** V138: a person's own comments on their goals and steps. A coach does not see them (D-138-1). */
@Service
@Transactional
@RequiredArgsConstructor
public class PlanCommentService {

    private final EntityLookup lookup;
    private final PlanCommentRepository repository;

    /** Newest first. */
    @Transactional(readOnly = true)
    public List<PlanCommentResponse> of(PlanCommentPlace place, Long recordId) {
        requireOwn(place, recordId);
        Long userId = lookup.userId();
        List<PlanComment> found = switch (place) {
            case GOAL -> repository.findByUserIdAndGoalIdAndArchivedFalseOrderByCreatedAtDescIdDesc(userId, recordId);
            case STEP -> repository.findByUserIdAndStepIdAndArchivedFalseOrderByCreatedAtDescIdDesc(userId, recordId);
        };
        return found.stream().map(PlanCommentService::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public PlanCommentResponse get(Long id) {
        return toResponse(own(id));
    }

    public PlanCommentResponse add(PlanCommentRequest request) {
        requireOwn(request.place(), request.recordId());
        return toResponse(repository.save(
                new PlanComment(lookup.userId(), request.place(), request.recordId(), request.body().trim())));
    }

    /** Removed comments are kept, so that Undo brings them back (rule 12). */
    public PlanCommentResponse setArchived(Long id, boolean archived) {
        PlanComment comment = own(id);
        comment.setArchived(archived);
        return toResponse(comment);
    }

    /** For the person's data export: removed ones too. */
    @Transactional(readOnly = true)
    public List<PlanCommentResponse> forExport(Long userId) {
        return repository.findByUserIdOrderById(userId).stream().map(PlanCommentService::toResponse).toList();
    }

    /** Answers 404 for a goal or step of another person. */
    private void requireOwn(PlanCommentPlace place, Long recordId) {
        switch (place) {
            case GOAL -> lookup.goal(recordId);
            case STEP -> lookup.step(recordId);
        }
    }

    private PlanComment own(Long id) {
        return repository.findById(id).filter(comment -> comment.getUserId().equals(lookup.userId()))
                .orElseThrow(() -> new ResourceNotFoundException("Comment not found: " + id));
    }

    private static PlanCommentResponse toResponse(PlanComment comment) {
        Long goalId = comment.getGoalId();
        return goalId != null
                ? new PlanCommentResponse(comment.getId(), PlanCommentPlace.GOAL, goalId, comment.getBody(), comment.isArchived(), comment.getCreatedAt())
                : new PlanCommentResponse(comment.getId(), PlanCommentPlace.STEP, comment.getStepId(), comment.getBody(), comment.isArchived(),
                        comment.getCreatedAt());
    }
}
