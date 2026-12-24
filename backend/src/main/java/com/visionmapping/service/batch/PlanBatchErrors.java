package com.visionmapping.service.batch;

import com.visionmapping.entity.PlanBatchItem.FailureKind;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.exception.ResourceNotFoundException;
import com.visionmapping.exception.StateConflictException;
import com.visionmapping.exception.TooManyRequestsException;
import com.visionmapping.service.connector.mcp.McpToolException;
import jakarta.persistence.LockTimeoutException;
import jakarta.persistence.OptimisticLockException;
import jakarta.persistence.PessimisticLockException;
import jakarta.persistence.QueryTimeoutException;
import jakarta.validation.ConstraintViolationException;
import java.sql.SQLException;
import java.sql.SQLRecoverableException;
import java.sql.SQLTransientException;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.RecoverableDataAccessException;
import org.springframework.dao.TransientDataAccessException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.transaction.CannotCreateTransactionException;
import org.springframework.transaction.TransactionTimedOutException;

/** V90 (FR-90-20, FR-90-23): the kind of a failure, and plain words for it. */
public final class PlanBatchErrors {

    public static final String TEMPORARY_TEXT = "Could not save yet.";
    static final String UNEXPECTED = "This could not be saved as it is. Change it and ask again.";

    private PlanBatchErrors() {
    }

    /** One failure, in words a person can read. */
    public record Failure(FailureKind kind, String message) {
    }

    public static Failure of(Throwable error) {
        if (error instanceof McpToolException refused) {
            return new Failure(FailureKind.valueOf(refused.reason().name()), refused.getMessage());
        }
        if (error instanceof ResourceNotFoundException) {
            return new Failure(FailureKind.NOT_FOUND, error.getMessage());
        }
        if (error instanceof BusinessRuleException || error instanceof StateConflictException) {
            return new Failure(FailureKind.FIX_INPUT, error.getMessage());
        }
        if (error instanceof AccessDeniedException) {
            return new Failure(FailureKind.NOT_ALLOWED, "You may not make this change.");
        }
        if (error instanceof ConstraintViolationException invalid) {
            return new Failure(FailureKind.FIX_INPUT, invalid.getConstraintViolations().stream().findFirst()
                    .map(violation -> violation.getPropertyPath() + ": " + violation.getMessage()).orElse(UNEXPECTED));
        }
        return temporary(error) ? new Failure(FailureKind.TEMPORARY, TEMPORARY_TEXT) : new Failure(FailureKind.FIX_INPUT, UNEXPECTED);
    }

    /** Whether the app's own rules refused the change, so nothing unexpected happened. */
    public static boolean refusal(Throwable error) {
        return error instanceof McpToolException || error instanceof ResourceNotFoundException
                || error instanceof BusinessRuleException || error instanceof StateConflictException
                || error instanceof AccessDeniedException || error instanceof ConstraintViolationException;
    }

    /** Two items saved at the same moment took the same new code; the second only has to try again. */
    static boolean collision(Throwable error) {
        for (Throwable cause = error; cause != null; cause = cause.getCause()) {
            if (cause instanceof DataIntegrityViolationException
                    || cause instanceof SQLException sql && "23505".equals(sql.getSQLState())) {
                return true;
            }
        }
        return false;
    }

    /** A database timeout, a lock, no free connection or a lost connection: worth another try. */
    static boolean temporary(Throwable error) {
        for (Throwable cause = error; cause != null; cause = cause.getCause()) {
            if (cause instanceof TransientDataAccessException || cause instanceof RecoverableDataAccessException
                    || cause instanceof DataAccessResourceFailureException || cause instanceof CannotCreateTransactionException
                    || cause instanceof TransactionTimedOutException || cause instanceof TooManyRequestsException
                    || cause instanceof LockTimeoutException || cause instanceof PessimisticLockException
                    || cause instanceof OptimisticLockException || cause instanceof QueryTimeoutException
                    || cause instanceof SQLTransientException || cause instanceof SQLRecoverableException
                    || cause instanceof SQLException sql && temporaryState(sql.getSQLState())) {
                return true;
            }
        }
        return false;
    }

    /** SQL states: 08 lost connection, 40 rolled back by a lock, 53 and 57 server busy or restarting, 55 locked. */
    private static boolean temporaryState(String state) {
        return state != null && (state.startsWith("08") || state.startsWith("40") || state.startsWith("53")
                || state.startsWith("55") || state.startsWith("57"));
    }
}
