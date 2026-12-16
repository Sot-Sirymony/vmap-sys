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
import java.time.LocalDate;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * V55 (FR-55-07): one Focus item for one day, in the user's order (0 to 2).
 * It points at a step or a task and never changes it (BR-55-04).
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "daily_focus")
public class DailyFocus extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(name = "focus_date", nullable = false)
    private LocalDate focusDate;

    /** STEP or TASK. */
    @Column(name = "item_kind", nullable = false, length = 10)
    private String itemKind;

    @Column(name = "item_id", nullable = false)
    private Long itemId;

    @Column(nullable = false)
    private int position;

    /** V66 (D-66-11, GS-FR-15): was it the right thing to do, how well (1-5), and was it finished. */
    @Column(name = "right_thing")
    private Boolean rightThing;

    @Column(name = "quality")
    private Integer quality;

    @Column(name = "finished")
    private Boolean finished;
}
