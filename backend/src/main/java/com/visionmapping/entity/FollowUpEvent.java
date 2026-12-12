package com.visionmapping.entity;

import com.visionmapping.entity.enums.FollowUpEventType;
import com.visionmapping.entity.enums.FollowUpSourceType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** V44 (NFR-07): one audit row: a conversion, an undo, or an answer to "Is it resolved?". */
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "follow_up_events")
public class FollowUpEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "follow_up_id", nullable = false)
    private Long followUpId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private FollowUpEventType event;

    @Enumerated(EnumType.STRING)
    @Column(name = "source_type", nullable = false, length = 20)
    private FollowUpSourceType sourceType;

    @Column(name = "source_id", nullable = false)
    private Long sourceId;

    @Column(name = "record_kind", length = 10)
    private String recordKind;

    @Column(name = "record_id")
    private Long recordId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
}
