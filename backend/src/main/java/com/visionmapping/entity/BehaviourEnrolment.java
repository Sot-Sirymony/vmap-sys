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

/**
 * V92 (D-92-4, FR-92-15 to FR-92-19): a person's own choice for the behaviour
 * check. Off until they agree to the current text; a changed text asks again.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "behaviour_enrolments")
public class BehaviourEnrolment extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(nullable = false)
    private boolean agreed;

    /** The version of the text the person agreed to. */
    @Column(name = "text_version", length = 20)
    private String textVersion;

    @Column(name = "agreed_at")
    private Instant agreedAt;

    /** FR-92-17, FR-92-38: nothing is collected or checked until then. */
    @Column(name = "paused_until")
    private Instant pausedUntil;
}
