package com.visionmapping.entity;

import com.visionmapping.entity.enums.Currency;
import com.visionmapping.entity.enums.SituationEffect;
import com.visionmapping.entity.enums.SituationFieldType;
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
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** V134 (FR-134-04): a field the person added. The value is text in the form its type asks for. */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "situation_custom_fields")
public class SituationCustomField extends BaseAuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(nullable = false, length = 60)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(name = "field_type", nullable = false, length = 10)
    private SituationFieldType type;

    @Column(name = "field_value", nullable = false, length = 500)
    private String value;

    /** Only on a MONEY field. */
    @Enumerated(EnumType.STRING)
    @Column(length = 3)
    private Currency currency;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private SituationEffect effect;

    @Column(name = "no_ai", nullable = false)
    private boolean noAi;

    @Column(name = "keep_private", nullable = false)
    private boolean keepPrivate;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;
}
