package com.visionmapping.entity;

import com.visionmapping.entity.enums.Currency;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * V134 (FR-134-25, FR-134-26): what a step costs. It is not part of the step, so nothing that shows a step can show an
 * amount (BR-134-2). No estimate means "not known"; 0 means free.
 */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "step_costs")
public class StepCost {

    @Id
    @Column(name = "step_id")
    private Long stepId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    /** The dream's currency when the amount was typed: a step moved to a dream with another one is not counted there. */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 3)
    private Currency currency;

    @Column(name = "estimated_cost", precision = 14, scale = 2)
    private BigDecimal estimatedCost;

    @Column(name = "paid_cost", precision = 14, scale = 2)
    private BigDecimal paidCost;

    @Column(name = "paid_on")
    private LocalDate paidOn;

    @Column(name = "paid_recorded_at")
    private Instant paidRecordedAt;

    public boolean isPaid() {
        return paidCost != null;
    }
}
