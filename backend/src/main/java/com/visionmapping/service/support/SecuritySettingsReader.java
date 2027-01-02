package com.visionmapping.service.support;

import com.visionmapping.entity.SecuritySettings;
import com.visionmapping.repository.SecuritySettingsRepository;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Optional;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpMethod;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/**
 * V154 (FR-154-02 to FR-154-04): the one row of security settings, read once by a request that only reads.
 *
 * <p>Every API call asks it twice (the behaviour check and the two-step rule). The row is kept on the request and
 * nowhere longer, so a change counts from the next request (FR-92-10). A request that may change the settings, and
 * work outside a request, read the database each time.
 */
public final class SecuritySettingsReader {

    private static final String KEPT = SecuritySettingsReader.class.getName() + ".row";

    private SecuritySettingsReader() {
    }

    /** The row as it is now; empty when there is none. */
    public static Optional<SecuritySettings> read(SecuritySettingsRepository repository) {
        HttpServletRequest request = readOnlyRequest();
        if (request == null) {
            return repository.findById(SecuritySettings.SINGLE_ROW_ID);
        }
        if (request.getAttribute(KEPT) instanceof Kept kept) {
            return Optional.ofNullable(kept.row());
        }
        Optional<SecuritySettings> row = repository.findById(SecuritySettings.SINGLE_ROW_ID);
        request.setAttribute(KEPT, new Kept(row.orElse(null)));
        return row;
    }

    @Nullable
    private static HttpServletRequest readOnlyRequest() {
        if (!(RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes)) {
            return null;
        }
        HttpServletRequest request = attributes.getRequest();
        String method = request.getMethod();
        return HttpMethod.GET.matches(method) || HttpMethod.HEAD.matches(method) ? request : null;
    }

    private record Kept(@Nullable SecuritySettings row) {
    }
}
