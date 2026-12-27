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
 * V66 (GS-FR-26): a criticism received, the useful part, and the change it leads to.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "criticism_entries")
public class CriticismEntry extends BaseAuditableEntity implements LeadsToTask {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(name = "entry_date", nullable = false)
    private LocalDate entryDate;

    @Column(name = "source", nullable = false, length = 200)
    private String source;

    @Column(name = "what_said", nullable = false, length = 2000)
    private String whatSaid;

    @Column(name = "useful_part", length = 2000)
    private String usefulPart;

    @Column(name = "change_planned", length = 2000)
    private String changePlanned;

    /** V69 (DC-FR-08): the day the planned change was made, or null. */
    @Column(name = "change_made_on")
    private java.time.LocalDate changeMadeOn;

    @Column(name = "archived", nullable = false)
    private boolean archived;

    /** V107 (FR-107-14): the task this entry led to, for its owner only. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "task_id")
    private TaskItem task;
}
