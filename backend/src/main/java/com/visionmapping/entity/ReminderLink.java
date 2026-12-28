package com.visionmapping.entity;

import com.visionmapping.entity.enums.ReminderAction;
import com.visionmapping.entity.enums.ReminderChannel;
import com.visionmapping.entity.enums.ReminderChoice;
import com.visionmapping.entity.enums.ReminderMessageKind;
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

/** V87 (FR-87-15): one link in a reminder. The token itself is never stored, only its SHA-256. */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "reminder_links")
public class ReminderLink extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(name = "token_hash", nullable = false, length = 64)
    private String tokenHash;

    @Enumerated(EnumType.STRING)
    @Column(name = "action", nullable = false, length = 10)
    private ReminderAction action;

    /** Where the message with this link went (FR-87-32). */
    @Enumerated(EnumType.STRING)
    @Column(name = "channel", nullable = false, length = 10)
    @Builder.Default
    private ReminderChannel channel = ReminderChannel.EMAIL;

    /** STEP or TASK; null when the link is about the reminders themselves. */
    @Column(name = "item_kind", length = 4)
    private String itemKind;

    @Column(name = "item_id")
    private Long itemId;

    /** The item's date when the reminder was written. */
    @Column(name = "item_day")
    private LocalDate itemDay;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "used_at")
    private Instant usedAt;

    @Column(name = "undone_at")
    private Instant undoneAt;

    /** What Undo puts back; see ReminderLinkActions. */
    @Column(name = "before_state", length = 120)
    private String beforeState;

    /** V118 (FR-118-27): the message a TURN_OFF link stood in; null in links from before V118. */
    @Enumerated(EnumType.STRING)
    @Column(name = "message_kind", length = 10)
    private ReminderMessageKind messageKind;

    /** V118: what was pressed on a TURN_OFF link. */
    @Enumerated(EnumType.STRING)
    @Column(name = "choice", length = 10)
    private ReminderChoice choice;
}
