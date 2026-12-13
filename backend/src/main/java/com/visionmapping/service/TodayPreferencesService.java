package com.visionmapping.service;

import com.visionmapping.dto.request.TodayPreferencesRequest;
import com.visionmapping.dto.response.TodayPreferencesResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.service.support.EntityLookup;
import java.util.Arrays;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V55 (FR-55-12, FR-55-13): Customise Today, kept on the user so it follows
 * them to every device. Hiding a block keeps its data.
 */
@Service
@Transactional
@RequiredArgsConstructor
public class TodayPreferencesService {

    private final EntityLookup lookup;

    @Transactional(readOnly = true)
    public TodayPreferencesResponse get() {
        return toResponse(lookup.currentUser());
    }

    public TodayPreferencesResponse save(TodayPreferencesRequest request) {
        AppUser user = lookup.currentUser();
        List<String> hidden = request.hiddenBlocks().stream().distinct().sorted().toList();
        user.setTodayHiddenBlocks(hidden.isEmpty() ? null : String.join(",", hidden));
        user.setStartOnToday(request.startOnToday());
        return toResponse(user);
    }

    private static TodayPreferencesResponse toResponse(AppUser user) {
        String hidden = user.getTodayHiddenBlocks();
        List<String> blocks = hidden == null || hidden.isBlank() ? List.of() : Arrays.stream(hidden.split(",")).map(String::strip).toList();
        return new TodayPreferencesResponse(blocks, user.isStartOnToday());
    }
}
