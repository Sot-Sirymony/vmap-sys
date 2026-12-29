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

/** V134 (FR-134-27): the money set aside for one dream, and the currency of its steps' costs. Private to its owner. */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "dream_money")
public class DreamMoney {

    @Id
    @Column(name = "dream_id")
    private Long dreamId;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 3)
    private Currency currency;

    @Column(name = "money_left", precision = 14, scale = 2)
    private BigDecimal moneyLeft;

    @Column(name = "money_monthly", precision = 14, scale = 2)
    private BigDecimal moneyMonthly;

    /** The day the amount left was given; the count starts there. */
    @Column(name = "given_on")
    private LocalDate givenOn;

    @Column(name = "given_at")
    private Instant givenAt;
}
