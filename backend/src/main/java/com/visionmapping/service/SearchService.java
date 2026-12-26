package com.visionmapping.service;

import com.visionmapping.dto.response.SearchResultResponse;
import com.visionmapping.entity.AppUser;
import com.visionmapping.entity.enums.SearchKind;
import com.visionmapping.repository.SearchHit;
import com.visionmapping.repository.SearchRepository;
import com.visionmapping.repository.SearchText;
import com.visionmapping.security.Permission;
import com.visionmapping.security.PermissionService;
import com.visionmapping.service.support.EntityLookup;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * V98 (FR-98-19 to FR-98-25): finds the signed-in person's own records by a
 * part of their title, name or code. Archived records and private reflections
 * are never part of it (FR-98-25, BR-98-3), and the text is never logged
 * (NFR-98-03).
 */
@Service
public class SearchService {

    /** FR-98-20: at most this many of each kind. */
    static final int PER_KIND = 5;
    /** FR-98-23: one letter finds too much to be of use. */
    static final int SHORTEST = 2;

    private final EntityLookup lookup;
    private final PermissionService permissions;
    private final List<Source> sources;

    public SearchService(EntityLookup lookup, PermissionService permissions, SearchRepository repository) {
        this.lookup = lookup;
        this.permissions = permissions;
        // The permission is the one of the page that lists the kind. A new kind names its own.
        this.sources = List.of(
                new Source(SearchKind.VISION_AREA, Permission.USE_OWN_PLAN, repository::findVisionAreas),
                new Source(SearchKind.DREAM, Permission.USE_OWN_PLAN, repository::findDreams),
                new Source(SearchKind.GOAL, Permission.USE_OWN_PLAN, repository::findGoals),
                new Source(SearchKind.STEP, Permission.USE_OWN_PLAN, repository::findSteps),
                new Source(SearchKind.TASK, Permission.USE_OWN_PLAN, repository::findTasks),
                new Source(SearchKind.OBSTACLE, Permission.USE_OWN_PLAN, (userId, text, limit, includeHidden) -> repository.findObstacles(userId, text, limit)),
                new Source(SearchKind.PARTNER, Permission.USE_OWN_PLAN, (userId, text, limit, includeHidden) -> repository.findPartners(userId, text, limit)),
                new Source(SearchKind.RESOURCE, Permission.USE_OWN_PLAN, (userId, text, limit, includeHidden) -> repository.findResources(userId, text, limit)),
                new Source(SearchKind.MESSAGE, Permission.USE_OWN_PLAN, (userId, text, limit, includeHidden) -> repository.findMessages(userId, text, limit)));
    }

    @Transactional(readOnly = true)
    public List<SearchResultResponse> search(String typed) {
        return search(typed, false);
    }

    /** V102.1 (BRD 6.4): hidden plan records are found only when asked for. */
    @Transactional(readOnly = true)
    public List<SearchResultResponse> search(String typed, boolean includeHidden) {
        if (typed.strip().length() < SHORTEST) {
            return List.of();
        }
        AppUser user = lookup.currentUser();
        SearchText text = SearchText.of(typed);
        List<SearchResultResponse> results = new ArrayList<>();
        for (Source source : sources) {
            if (permissions.has(user, source.page())) {
                source.finder().find(user.getId(), text, Limit.of(PER_KIND), includeHidden).stream()
                        .map(hit -> new SearchResultResponse(source.kind(), hit.id(), hit.code(), hit.title(), hit.parentTitle()))
                        .forEach(results::add);
            }
        }
        return results;
    }

    private record Source(SearchKind kind, Permission page, Finder finder) {
    }

    @FunctionalInterface
    private interface Finder {
        List<SearchHit> find(Long userId, SearchText text, Limit limit, boolean includeHidden);
    }
}
