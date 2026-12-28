package com.visionmapping.config;

import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.service.savedonce.SavedRecords;
import com.visionmapping.service.savedonce.SavedRequests;
import com.visionmapping.service.savedonce.SavedRequests.Saved;
import com.visionmapping.service.support.UserCacheEvictor;
import com.visionmapping.web.ApiResponses;
import com.visionmapping.web.SavedOnce;
import java.net.URI;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.regex.Pattern;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import tools.jackson.databind.ObjectMapper;

/**
 * V118 (FR-118-02 to FR-118-06, NFR-118-01): a create with a save number runs in one transaction with the note of that
 * number. The same number again answers with the record made the first time and makes nothing.
 */
@Aspect
@Component
public class SavedOnceAspect {

    /** The number the browser gives a save. */
    public static final String HEADER = "Idempotency-Key";
    /** On an answer that made nothing: when the record was saved. */
    public static final String SAVED_AT = "Idempotency-Saved-At";
    /** On such an answer: "true" when the form was changed after that save (FR-118-06). */
    public static final String CHANGED = "Idempotency-Changed";

    private static final Pattern NUMBER = Pattern.compile("[A-Za-z0-9-]{16,64}");

    private final SavedRequests requests;
    private final SavedRecords records;
    private final ObjectMapper json;
    private final UserCacheEvictor cache;
    private final TransactionTemplate transaction;

    public SavedOnceAspect(SavedRequests requests, SavedRecords records, ObjectMapper json, UserCacheEvictor cache,
            PlatformTransactionManager transactions) {
        this.requests = requests;
        this.records = records;
        this.json = json;
        this.cache = cache;
        this.transaction = new TransactionTemplate(transactions);
    }

    /** Carries a checked exception of the create out of the transaction, which then takes the note back too. */
    private static final class Failed extends RuntimeException {

        private static final long serialVersionUID = 1L;

        Failed(Throwable cause) {
            super(cause);
        }
    }

    @Around("@annotation(once)")
    public Object once(ProceedingJoinPoint create, SavedOnce once) throws Throwable {
        String number = ((ServletRequestAttributes) RequestContextHolder.currentRequestAttributes()).getRequest().getHeader(HEADER);
        Long userId = UserCacheEvictor.currentUserIdOrNull();
        if (number == null || userId == null) {
            return create.proceed();
        }
        if (!NUMBER.matcher(number).matches()) {
            throw new BusinessRuleException("The save number must be 16 to 64 letters, digits or dashes.");
        }
        String hash = hash(json.writeValueAsBytes(create.getArgs()));
        try {
            return transaction.execute(status -> requests.claim(userId, number, once.value(), hash)
                    ? make(create, userId, number) : madeBefore(once, requests.find(userId, number), hash));
        } catch (Failed failed) {
            throw failed.getCause();
        } finally {
            // The services did this before the transaction ended; a read in between may have kept the old lists.
            cache.evictAll(userId);
        }
    }

    private ResponseEntity<?> make(ProceedingJoinPoint create, Long userId, String number) {
        ResponseEntity<?> answer = (ResponseEntity<?>) proceed(create);
        URI location = answer.getHeaders().getLocation();
        if (location == null) {
            throw new IllegalStateException("A create with @SavedOnce answers with its Location");
        }
        String path = location.getPath();
        requests.made(userId, number, Long.valueOf(path.substring(path.lastIndexOf('/') + 1)));
        return answer;
    }

    private static Object proceed(ProceedingJoinPoint create) {
        try {
            return create.proceed();
        } catch (RuntimeException | Error problem) {
            throw problem;
        } catch (Throwable problem) {
            throw new Failed(problem);
        }
    }

    private ResponseEntity<Object> madeBefore(SavedOnce once, Saved saved, String hash) {
        if (saved.kind() != once.value() || saved.recordId() == null) {
            throw new BusinessRuleException("This save number was used for something else.");
        }
        ResponseEntity<Object> answer = ApiResponses.created(saved.recordId(), records.read(saved.kind(), saved.recordId()));
        return ResponseEntity.status(answer.getStatusCode()).headers(answer.getHeaders())
                .header(SAVED_AT, saved.at().toString())
                .header(CHANGED, String.valueOf(!saved.bodyHash().equals(hash)))
                .body(answer.getBody());
    }

    private static String hash(byte[] body) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(body));
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException("SHA-256 is part of every Java runtime", impossible);
        }
    }
}
