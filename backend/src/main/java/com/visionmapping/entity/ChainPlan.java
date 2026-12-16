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
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * V66 (D-66-14, GS-FR-25): the plan for one chain: the belief, its counter-statement and this week's action.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "chain_plans")
public class ChainPlan extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(name = "chain_key", nullable = false, length = 32)
    private String chainKey;

    @Column(name = "limiting_belief", length = 1000)
    private String limitingBelief;

    @Column(name = "counter_statement", length = 1000)
    private String counterStatement;

    @Column(name = "week_action", length = 1000)
    private String weekAction;

    @Column(name = "status", nullable = false, length = 12)
    @Builder.Default
    private String status = "NOT_STARTED";
}
