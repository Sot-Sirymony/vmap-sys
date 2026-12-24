package com.visionmapping.entity;

import com.visionmapping.entity.enums.TwoFactorScope;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * V24 (BRD 24.0.0, SA-FR-01): the one row of sign-in method settings. Seeded by
 * V92 with today's behaviour. Admins are never affected by the method switches
 * (D-24-5).
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "security_settings")
public class SecuritySettings extends BaseAuditableEntity {

    public static final long SINGLE_ROW_ID = 1L;

    @Id
    private Long id;

    @Column(name = "password_sign_in", nullable = false)
    private boolean passwordSignIn;

    @Column(name = "google_sign_in", nullable = false)
    private boolean googleSignIn;

    @Enumerated(EnumType.STRING)
    @Column(name = "two_factor_scope", nullable = false, length = 20)
    private TwoFactorScope twoFactorScope;

    /** V91 (FR-91-01): switch 1, biometric sign-in for anyone at all. Off at first. */
    @Column(name = "biometric_sign_in", nullable = false)
    private boolean biometricSignIn;

    /** V91 (FR-91-02, D-91-1 A): switch 2, people who are not Admins may use it too. Off at first. */
    @Column(name = "biometric_for_users", nullable = false)
    private boolean biometricForUsers;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "updated_by_id")
    private AppUser updatedBy;

    /** V93 (FR-93-01): switch 1, email sign-in for the whole system. Off at first. */
    @Column(name = "email_sign_in", nullable = false)
    private boolean emailSignIn;

    /** V93 (FR-93-02): switch 2, email sign-in for everyone who is not an Admin. Off at first. */
    @Column(name = "email_for_users", nullable = false)
    private boolean emailForUsers;

    /** V92 (FR-92-01): switch 1, the behaviour check for the whole system. Off at first. */
    @Column(name = "behaviour_check", nullable = false)
    private boolean behaviourCheck;

    /** V92 (FR-92-02, D-92-3): switch 2, people who are not Admins may use it. Off at first. */
    @Column(name = "behaviour_for_users", nullable = false)
    private boolean behaviourForUsers;

    /** V92 (FR-92-05): RECORD (first state) or ASK. */
    @Enumerated(EnumType.STRING)
    @Column(name = "behaviour_action", nullable = false, length = 10)
    private com.visionmapping.entity.enums.BehaviourAction behaviourAction = com.visionmapping.entity.enums.BehaviourAction.RECORD;
}
