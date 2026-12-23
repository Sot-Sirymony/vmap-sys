package com.visionmapping.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** V90 (FR-90-13 to FR-90-23): one change of a {@link PlanBatch}, saved in its own transaction. */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "plan_batch_items")
public class PlanBatchItem extends BaseAuditableEntity {

    public enum State {
        /** Ticked in a table nobody approved yet. */
        READY,
        WAITING, RUNNING, RETRYING, DONE,
        /** Already in the plan, or its new parent was not added. */
        SKIPPED,
        FAILED, UNTICKED, CANCELLED;

        public boolean open() {
            return this == WAITING || this == RUNNING || this == RETRYING;
        }
    }

    /** FR-90-20: why an item was not saved. Only TEMPORARY is tried again by itself. */
    public enum FailureKind { TEMPORARY, FIX_INPUT, NOT_ALLOWED, NOT_FOUND, CHANGED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "batch_id", nullable = false, updatable = false)
    private Long batchId;

    @Column(name = "row_no", nullable = false)
    private int rowNo;

    @Column(length = 80)
    private String ref;

    @Column(name = "depends_on", nullable = false, length = 1000)
    private String dependsOn;

    @Column(nullable = false, length = 80)
    private String lane;

    @Column(nullable = false)
    private boolean exclusive;

    @Column(nullable = false, length = 40)
    private String tool;

    @Column(nullable = false, length = 30)
    private String kind;

    @Column(nullable = false, length = 10)
    private String action;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String input;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String shown;

    @Column(columnDefinition = "TEXT")
    private String base;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private State state;

    @Column(nullable = false)
    private int tries;

    @Column(name = "next_try_at")
    private Instant nextTryAt;

    @Column(name = "claim_token", length = 40)
    private String claimToken;

    @Column(name = "lease_until")
    private Instant leaseUntil;

    @Enumerated(EnumType.STRING)
    @Column(name = "failure_kind", length = 12)
    private FailureKind failureKind;

    @Column(length = 1000)
    private String message;

    @Column(name = "result_code", length = 20)
    private String resultCode;

    @Column(name = "result_id")
    private Long resultId;

    @Column(name = "result_path", length = 200)
    private String resultPath;

    @Column(name = "change_id")
    private Long changeId;

    @Column(name = "request_id", nullable = false, length = 80)
    private String requestId;

    @Column(name = "started_at")
    private Instant startedAt;

    @Column(name = "finished_at")
    private Instant finishedAt;

    /** The rows this one needs first. */
    public List<Integer> needs() {
        return rows(dependsOn);
    }

    public static List<Integer> rows(String stored) {
        return Arrays.stream(stored.split(",")).filter(part -> !part.isBlank()).map(Integer::valueOf).toList();
    }

    public static String stored(List<Integer> rows) {
        return rows.stream().distinct().map(String::valueOf).collect(Collectors.joining(","));
    }
}
