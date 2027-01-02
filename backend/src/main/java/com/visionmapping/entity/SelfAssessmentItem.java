package com.visionmapping.entity;

import com.visionmapping.entity.enums.GapCoverMethod;
import com.visionmapping.entity.enums.Relevance;
import com.visionmapping.entity.enums.SelfAssessmentSource;
import com.visionmapping.entity.enums.SituationLevel;
import com.visionmapping.entity.enums.StrengthKind;
import com.visionmapping.entity.enums.TopGapNeed;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.jspecify.annotations.Nullable;

/**
 * FR-79 to FR-83: one strength or weakness, with a real example as evidence,
 * judged against one dream. An optional outside view records what someone
 * else said. A high-relevance weakness carries the one way it is covered and
 * the record that way created, so removing the gap can offer to remove it.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "self_assessment_items")
public class SelfAssessmentItem extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dream_id", nullable = false)
    private Dream dream;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StrengthKind kind;

    @Column(nullable = false, length = 300)
    private String description;

    @Column(length = 2000)
    private String evidence;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Relevance relevance;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private SelfAssessmentSource source;

    @Column(name = "outside_by", length = 160)
    private String outsideBy;

    @Column(name = "outside_view", length = 2000)
    private String outsideView;

    /** Null when there is no outside view; false flags a mismatch (FR-83). */
    @Column(name = "outside_agrees")
    private Boolean outsideAgrees;

    @Enumerated(EnumType.STRING)
    @Column(name = "cover_method", length = 20)
    private GapCoverMethod coverMethod;

    @Column(name = "cover_note", length = 1000)
    private String coverNote;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "linked_partner_id")
    private Partner linkedPartner;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "linked_step_id")
    private VisionStep linkedStep;

    /** 6 for the resource gap list, 7 for the leverage map. */
    @Column(name = "linked_module_number")
    private Integer linkedModuleNumber;

    /** The exercise row as it was added, so the same row can be found again. */
    @Column(name = "linked_module_row", length = 4000)
    private String linkedModuleRow;

    /** V134 (FR-134-17): what the comparison found; null for an item typed by hand. */
    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private SituationLevel level;

    /** V134 (FR-134-21): one of the at most three gaps the person works on first. */
    @Column(name = "top_gap", nullable = false)
    private boolean topGap;

    /** V134 (FR-134-22): the next action, a step or a task of the dream. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "action_step_id")
    private VisionStep actionStep;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "action_task_id")
    private TaskItem actionTask;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "linked_helper_id")
    private Helper linkedHelper;

    /** The partner or helper was there before this gap, so removing the cover leaves it. */
    @Column(name = "cover_existing", nullable = false)
    private boolean coverExisting;

    @Column(nullable = false)
    private boolean archived;

    public boolean isHighWeakness() {
        return kind == StrengthKind.WEAKNESS && relevance == Relevance.HIGH;
    }

    /** The step or task to do next, when it is not archived. A learning step is an action already. */
    public Optional<NextAction> nextAction() {
        if (actionTask != null && !actionTask.isArchived()) {
            return Optional.of(new NextAction(actionTask.getStep().getId(), actionTask.getId(), actionTask.getTitle(), actionTask.getDueDate()));
        }
        return Stream.of(actionStep, linkedStep).filter(step -> step != null && !step.isArchived()).findFirst()
                .map(step -> new NextAction(step.getId(), null, step.getTitle(), step.getTargetDate()));
    }

    /** FR-134-22: an accepted gap needs nothing more. */
    public List<TopGapNeed> needs() {
        if (!topGap || coverMethod == GapCoverMethod.ACCEPT) {
            return List.of();
        }
        Optional<NextAction> next = nextAction();
        List<TopGapNeed> needs = new ArrayList<>();
        if (next.isEmpty()) {
            needs.add(TopGapNeed.ACTION);
        } else if (next.get().dueOn() == null) {
            needs.add(TopGapNeed.DATE);
        }
        if (coverMethod == null) {
            needs.add(TopGapNeed.HELPER);
        }
        return needs;
    }

    /** {@code taskId} is null when the action is the step itself. */
    public record NextAction(Long stepId, @Nullable Long taskId, String title, @Nullable LocalDate dueOn) {
    }

    public void clearCover() {
        coverMethod = null;
        coverNote = null;
        linkedPartner = null;
        linkedHelper = null;
        coverExisting = false;
        linkedStep = null;
        linkedModuleNumber = null;
        linkedModuleRow = null;
    }
}
