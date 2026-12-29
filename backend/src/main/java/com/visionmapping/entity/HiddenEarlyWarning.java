package com.visionmapping.entity;

import com.visionmapping.entity.enums.EarlyWarningKind;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** V134 (FR-134-31): an early warning the person hid; it is shown again when its figures change. */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "hidden_early_warnings")
public class HiddenEarlyWarning {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "dream_id", nullable = false)
    private Long dreamId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EarlyWarningKind kind;

    @Column(nullable = false, length = 64)
    private String figures;
}
