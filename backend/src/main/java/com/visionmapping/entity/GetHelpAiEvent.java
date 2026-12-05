package com.visionmapping.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * V40 (BRD 40, D-40-11): one count for the Get help assistant: a call, an
 * answer shown or answered with questions, a suggestion used, edited or
 * dismissed, or a rule that failed. Never any text (GA-NFR-04). Ids are plain
 * columns: a deleted account only loses its link (see AccountService).
 */
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "get_help_ai_events")
public class GetHelpAiEvent {

    /** A Claude call, counted for the call limit (GA-NFR-02). */
    public static final String CALLED = "CALLED";
    public static final String SHOWN = "SHOWN";
    public static final String QUESTIONS = "QUESTIONS";
    public static final String USED = "USED";
    public static final String EDITED = "EDITED";
    public static final String DISMISSED = "DISMISSED";
    /** A rule that failed on an assistant answer, before it was shown. */
    public static final String ANSWER_FAIL = "ANSWER_FAIL";
    /** A rule that failed when the participant's own request was checked. */
    public static final String CHECK_FAIL = "CHECK_FAIL";
    /** A check run, so the share of checks a rule fails can be worked out. */
    public static final String CHECKED = "CHECKED";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id")
    private Long userId;

    @Column(nullable = false, length = 20)
    private String mode;

    @Column(nullable = false, length = 16)
    private String event;

    @Column(length = 8)
    private String rule;

    @Column(name = "limit_key", length = 80)
    private String limitKey;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
}
