package com.visionmapping.entity;

import jakarta.persistence.Column;
import com.visionmapping.entity.enums.WorkStatus;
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
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * V66 (GS-FR-08 to GS-FR-14): one Daily Log day: read, captured (the verse of the day), planned (the action) and reflected.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "daily_entries")
public class DailyEntry extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(name = "entry_date", nullable = false)
    private LocalDate entryDate;

    @Column(name = "chapter", nullable = false)
    private Integer chapter;

    @Column(name = "read_done", nullable = false)
    private boolean readDone;

    @Column(name = "action_text", length = 1000)
    private String actionText;

    /** GS-FR-12: the dream step chosen for today. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "top_step_id")
    private VisionStep topStep;

    @Column(name = "step_done", nullable = false)
    private boolean stepDone;

    /** V69 (CEO R3): the step's status before the tick completed it, for Undo; null when the tick changed nothing. */
    @Enumerated(EnumType.STRING)
    @Column(name = "step_status_before", length = 32)
    private WorkStatus stepStatusBefore;

    @Column(name = "minutes")
    private Integer minutes;

    /** YES, PARTLY or NO. */
    @Column(name = "applied", length = 10)
    private String applied;

    @Column(name = "lesson", length = 2000)
    private String lesson;

    /** V67 (GW-FR-09): "What happened?" in the evening reflection. */
    @Column(name = "what_happened", length = 2000)
    private String whatHappened;

    /** GS-NFR-02: seconds spent on the morning and evening routine. */
    @Column(name = "routine_seconds", nullable = false)
    private int routineSeconds;
}
