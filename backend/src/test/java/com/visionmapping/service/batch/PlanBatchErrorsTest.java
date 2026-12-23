package com.visionmapping.service.batch;

import static org.assertj.core.api.Assertions.assertThat;

import com.visionmapping.entity.PlanBatchItem.FailureKind;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.service.connector.mcp.McpToolException;
import java.sql.SQLException;
import java.time.Duration;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.dao.CannotAcquireLockException;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.QueryTimeoutException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.transaction.CannotCreateTransactionException;
import org.springframework.transaction.TransactionTimedOutException;

/** V90 (FR-90-20, FR-90-21): which failures are tried again, and how long to wait. */
class PlanBatchErrorsTest {

    static Stream<Arguments> failures() {
        return Stream.of(
                Arguments.of(new QueryTimeoutException("slow"), FailureKind.TEMPORARY),
                Arguments.of(new CannotAcquireLockException("locked"), FailureKind.TEMPORARY),
                Arguments.of(new CannotCreateTransactionException("no free connection"), FailureKind.TEMPORARY),
                Arguments.of(new TransactionTimedOutException("slow"), FailureKind.TEMPORARY),
                Arguments.of(new DataAccessResourceFailureException("gone"), FailureKind.TEMPORARY),
                Arguments.of(new IllegalStateException(new SQLException("lost", "08006")), FailureKind.TEMPORARY),
                Arguments.of(new IllegalStateException(new SQLException("deadlock", "40P01")), FailureKind.TEMPORARY),
                Arguments.of(new IllegalStateException(new SQLException("restarting", "57P01")), FailureKind.TEMPORARY),
                Arguments.of(new BusinessRuleException("The due date is late."), FailureKind.FIX_INPUT),
                Arguments.of(new McpToolException("Bad value."), FailureKind.FIX_INPUT),
                Arguments.of(new IllegalStateException("bug"), FailureKind.FIX_INPUT),
                Arguments.of(new IllegalStateException(new SQLException("too long", "22001")), FailureKind.FIX_INPUT),
                Arguments.of(new ResourceNotFoundException("Task not found: 4"), FailureKind.NOT_FOUND),
                Arguments.of(new McpToolException("No task.", McpToolException.Reason.NOT_FOUND), FailureKind.NOT_FOUND),
                Arguments.of(new McpToolException("No.", McpToolException.Reason.NOT_ALLOWED), FailureKind.NOT_ALLOWED),
                Arguments.of(new AccessDeniedException("no"), FailureKind.NOT_ALLOWED));
    }

    @ParameterizedTest
    @MethodSource("failures")
    void eachErrorHasItsKind(RuntimeException error, FailureKind kind) {
        assertThat(PlanBatchErrors.of(error).kind()).isEqualTo(kind);
        // FR-90-23: words for a person, never the text of an unexpected error.
        assertThat(PlanBatchErrors.of(error).message()).isNotBlank().doesNotContain("Exception").isNotEqualTo("bug");
    }

    @Test
    void aTakenCodeIsACollisionNotAFailure() {
        assertThat(PlanBatchErrors.collision(new DataIntegrityViolationException("unique"))).isTrue();
        assertThat(PlanBatchErrors.collision(new IllegalStateException(new SQLException("unique", "23505")))).isTrue();
        assertThat(PlanBatchErrors.collision(new QueryTimeoutException("slow"))).isFalse();
    }

    @Test
    void theWaitsGrowFromTwoToThirtyTwoSecondsWithSomeRandomness() {
        long[] seconds = {2, 4, 8, 16, 32};
        for (int tries = 1; tries <= seconds.length; tries++) {
            for (int i = 0; i < 50; i++) {
                assertThat(PlanBatchQueue.wait(tries)).isBetween(Duration.ofMillis(seconds[tries - 1] * 800),
                        Duration.ofMillis(seconds[tries - 1] * 1200));
            }
        }
    }
}
