package com.visionmapping.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.reset;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.visionmapping.service.support.ProgressCalculator;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import tools.jackson.databind.JsonNode;

/** V102 (NFR-102-01): when the last part fails, archive, restore and undo leave every record as it was. */
class ArchiveAllOrNothingFlowTests extends ArchivePlanSupport {

    @MockitoSpyBean
    private ProgressCalculator progress;

    @Test
    void aFailureAtTheEndSavesNothing() throws Exception {
        Plan plan = plan(register("all-or-nothing"));
        List<JsonNode> open = snapshot(plan);
        failAtTheEnd();
        mockMvc.perform(delete(plan.step(0)).header("Authorization", "Bearer " + plan.user())).andExpect(status().is5xxServerError());
        reset(progress);
        assertThat(snapshot(plan)).isEqualTo(open);

        archive(plan.user(), plan.dreamPath(), "Not now");
        List<JsonNode> archived = snapshot(plan);
        failAtTheEnd();
        mockMvc.perform(post(plan.dreamPath() + "/restore").header("Authorization", "Bearer " + plan.user())).andExpect(status().is5xxServerError());
        send(post("/api/v1/archive/restore"), plan.user(), items("DREAM", plan.dream())).andExpect(status().is5xxServerError());
        reset(progress);
        assertThat(snapshot(plan)).isEqualTo(archived);

        JsonNode restored = restoreCall(plan.user(), items("DREAM", plan.dream()));
        failAtTheEnd();
        undoRestore(plan.user(), restored).andExpect(status().is5xxServerError());
        reset(progress);
        assertThat(snapshot(plan)).isEqualTo(open);
    }

    private void failAtTheEnd() {
        doThrow(new IllegalStateException("test failure")).when(progress).refreshAfterArchiveChange(any(), any());
    }
}
