package com.visionmapping.service;

import com.visionmapping.dto.request.SaveTimeZoneRequest;
import com.visionmapping.dto.response.TimeZoneResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.service.support.GrowthClock;
import com.visionmapping.service.support.UserCacheEvictor;
import com.visionmapping.util.UserScope;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** V111 (FR-111-01 to FR-111-05): the one time zone of a person. Changing it changes no date in the plan (BR-111-2). */
@Service
@Transactional
@RequiredArgsConstructor
public class TimeZoneService {

    static final String UNKNOWN = "That time zone was not recognized.";

    private final UserScope userScope;
    private final UserCacheEvictor cacheEvictor;

    @Transactional(readOnly = true)
    public TimeZoneResponse current() {
        return new TimeZoneResponse(userScope.currentUser().getTimeZone());
    }

    public TimeZoneResponse save(SaveTimeZoneRequest request) {
        if (!GrowthClock.isKnownZone(request.timeZone())) {
            throw new BusinessRuleException(UNKNOWN);
        }
        AppUser user = userScope.currentUser();
        if (user.getTimeZone() == null || !request.onlyIfNone()) {
            user.setTimeZone(request.timeZone());
            // Stored answers count late work by the day of the old zone.
            cacheEvictor.evictAll(user.getId());
        }
        return new TimeZoneResponse(user.getTimeZone());
    }
}
