package com.visionmapping.entity;

import com.visionmapping.entity.enums.ReminderChannel;
import com.visionmapping.entity.enums.ReminderKind;
import com.visionmapping.entity.enums.ReminderReason;
import com.visionmapping.entity.enums.ReminderSendState;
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
import java.time.Instant;
import java.time.LocalDate;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** V87 (FR-87-09, FR-87-33): one reminder of one day on one channel. Never a title or any text. */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "reminder_sends")
public class ReminderSend extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(name = "reminder_day", nullable = false)
    private LocalDate day;

    @Enumerated(EnumType.STRING)
    @Column(name = "kind", nullable = false, length = 20)
    private ReminderKind kind;

    @Enumerated(EnumType.STRING)
    @Column(name = "channel", nullable = false, length = 10)
    private ReminderChannel channel;

    @Enumerated(EnumType.STRING)
    @Column(name = "state", nullable = false, length = 10)
    private ReminderSendState state;

    /** V118 (FR-118-18): why it was not sent; null when it was, or on rows from before V118. */
    @Enumerated(EnumType.STRING)
    @Column(name = "reason", length = 20)
    private ReminderReason reason;

    @Column(name = "tries", nullable = false)
    private int tries;

    /** How many of the message's links were pressed (FR-87-32). */
    @Column(name = "actions_used", nullable = false)
    private int actionsUsed;

    @Column(name = "sent_at")
    private Instant sentAt;

    /** The first visit within 24 hours of sending (BO-87-5). */
    @Column(name = "returned_at")
    private Instant returnedAt;
}
