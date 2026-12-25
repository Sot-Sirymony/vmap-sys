package com.visionmapping.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.visionmapping.entity.AppUser;
import com.visionmapping.repository.SearchHit;
import com.visionmapping.repository.SearchRepository;
import com.visionmapping.repository.SearchText;
import com.visionmapping.security.PermissionService;
import com.visionmapping.service.support.EntityLookup;
import java.util.List;
import org.junit.jupiter.api.Test;

/** V98 (BRD 98, Data and API): a kind needs the permission of the page that lists it. */
class SearchServiceTest {

    private final EntityLookup lookup = mock(EntityLookup.class);
    private final SearchRepository repository = mock(SearchRepository.class);
    private final SearchService service = new SearchService(lookup, PermissionService.withBuiltInRoles(), repository);

    @Test
    void aRoleWithoutThePagesPermissionGetsNothingAndNoQueryRuns() {
        signedInAs("NO_PLAN");

        assertThat(service.search("lantern")).isEmpty();
        verifyNoInteractions(repository);
    }

    @Test
    void aRoleWithThePermissionGetsTheRecords() {
        signedInAs("USER");
        when(repository.findGoals(eq(7L), any(), any(), eq(false))).thenReturn(List.of(new SearchHit(3L, "G-003", "Lantern", "Dream")));

        assertThat(service.search("lantern")).singleElement()
                .satisfies(found -> assertThat(found.parentTitle()).isEqualTo("Dream"));
    }

    @Test
    void theTextNeverShowsItself() {
        assertThat(SearchText.of(" Secret ")).hasToString("SearchText[6 characters]");
    }

    private void signedInAs(String role) {
        AppUser user = new AppUser();
        user.setId(7L);
        user.setRole(role);
        when(lookup.currentUser()).thenReturn(user);
    }
}
