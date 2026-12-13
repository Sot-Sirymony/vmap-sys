package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/**
 * V51 FR-51-04: how a series moved, one point per final report in period
 * order, read from each report's frozen figures (NFR-51-03), never
 * recomputed. onTrack, atRisk and offTrack count goals by health; done counts
 * goals that are complete. verified is false when a report's figures failed
 * their check: its point is still shown, marked.
 */
public record ReportTrendResponse(Long seriesId, String scopeKind, String scopeLabel, List<Point> points) {

    public ReportTrendResponse {
        points = Copies.list(points);
    }

    public record Point(Long reportId, String code, String name, String periodKind, LocalDate periodFrom, LocalDate periodTo,
                        Instant finalizedAt, boolean verified, BigDecimal overallProgress, long onTrack, long atRisk, long offTrack,
                        long done, long overdueTasks, long blockedTasks) {
    }
}
