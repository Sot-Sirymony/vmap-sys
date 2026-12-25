package com.visionmapping.security.audit;

import com.visionmapping.dto.response.SecurityEventResponse;
import com.visionmapping.dto.response.PagedResponse;
import com.visionmapping.dto.response.SecurityLogResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.repository.AppUserRepository;
import com.visionmapping.entity.SecurityEvent;
import com.visionmapping.repository.SecurityEventRepository;
import com.visionmapping.security.Permission;
import com.visionmapping.security.PermissionService;
import com.visionmapping.service.support.EntityLookup;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Collection;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** V10 (SEC-09-05): admins read the security log. Read-only; nothing here can change it. */
@Service
@RequiredArgsConstructor
public class SecurityLogService {

    static final int MAX_PAGE_SIZE = 100;

    private final SecurityEventRepository repository;
    private final SecurityAlertService alerts;
    private final EntityLookup lookup;
    private final Clock clock;
    private final PermissionService permissions;
    private final AppUserRepository users;

    @Transactional(readOnly = true)
    public SecurityLogResponse search(Collection<SecurityEventType> types, SecurityOutcome outcome, Long actorId, Long accountId,
                                      LocalDate from, LocalDate to, int page, int size) {
        AppUser viewer = lookup.currentUser();
        permissions.require(viewer, Permission.VIEW_SECURITY_LOG, "Only an administrator can read the security log.");
        int pageSize = Math.max(1, Math.min(size, MAX_PAGE_SIZE));
        Instant start = from == null ? Instant.EPOCH : from.atStartOfDay(ZoneOffset.UTC).toInstant();
        Instant end = to == null ? clock.instant().plusSeconds(60) : to.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant();
        // V104 (FR-104-37): one kind, the kinds of a topic, or all of them.
        Collection<SecurityEventType> kinds = types == null || types.isEmpty() ? EnumSet.allOf(SecurityEventType.class) : types;
        Page<SecurityEvent> found = repository.search(kinds, outcome, actorId, accountId, start, end,
                PageRequest.of(Math.max(0, page), pageSize));
        return new SecurityLogResponse(PagedResponse.from(found, SecurityLogService::toResponse), alerts.recentAlerts(),
                permissions.has(viewer, Permission.VIEW_USERS) ? names(found.getContent()) : null);
    }

    /** The names of the accounts these events name; a deleted account is simply not there. */
    private Map<Long, String> names(List<SecurityEvent> events) {
        Set<Long> ids = events.stream()
                .flatMap(event -> Stream.of(event.getActorId(), "user".equals(event.getTargetType()) ? event.getTargetId() : null))
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        return users.findAllById(ids).stream().collect(Collectors.toMap(AppUser::getId, AppUser::getFullName));
    }

    private static SecurityEventResponse toResponse(SecurityEvent event) {
        return new SecurityEventResponse(event.getId(), event.getOccurredAt(), event.getEventType().name(),
                event.getOutcome().name(), event.getActorId(), event.getIpAddress(), event.getTargetType(),
                event.getTargetId(), event.getDetail());
    }
}
