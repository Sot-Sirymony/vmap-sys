package com.visionmapping.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** FR-72: a module's text in one language. Users read it; only an admin edits it (FR-78). */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "learning_module_content")
public class LearningModuleContent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "module_number", nullable = false)
    private Integer moduleNumber;

    @Column(nullable = false, length = 10)
    private String language;

    @Column(nullable = false, length = 160)
    private String title;

    @Column(nullable = false, length = 600)
    private String summary;

    @Column(nullable = false, length = 3000)
    private String guidance;

    @Column(name = "exercise_instructions", nullable = false, length = 1000)
    private String exerciseInstructions;

    @Column(name = "fields_json", length = 2000)
    private String fieldsJson;

    /** V66 (D-66-8, GS-FR-19): the module's one action step; pending content review. */
    @Column(name = "action_step", length = 500)
    private String actionStep;

    /** V119 (NFR-119-02): goes up with each change, so a save that started from an older text is refused. */
    @Builder.Default
    @Column(name = "text_version", nullable = false)
    private Integer textVersion = 0;

    /** V119 (FR-119-10): when the last change was made, and by whom. */
    @Column(name = "changed_at")
    private Instant changedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "changed_by_id")
    private AppUser changedBy;

    /** V119 (FR-119-10, D-119-2): the text from before the last change; no title means there is none. */
    @Column(name = "previous_title", length = 160)
    private String previousTitle;

    @Column(name = "previous_summary", length = 600)
    private String previousSummary;

    @Column(name = "previous_guidance", length = 3000)
    private String previousGuidance;

    @Column(name = "previous_exercise_instructions", length = 1000)
    private String previousExerciseInstructions;

    @Column(name = "previous_fields_json", length = 2000)
    private String previousFieldsJson;
}
