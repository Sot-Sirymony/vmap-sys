package com.visionmapping.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** V92 (FR-92-39): counts by week, Monday first, with no link to any person. */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "behaviour_week_counts")
public class BehaviourWeekCount {

    @Id
    @Column(name = "week_start")
    private LocalDate weekStart;

    @Column(nullable = false)
    private int warnings;

    @Column(name = "verify_asked", nullable = false)
    private int verifyAsked;

    @Column(nullable = false)
    private int verified;

    @Column(nullable = false)
    private int failed;
}
