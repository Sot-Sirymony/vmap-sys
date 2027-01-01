package com.visionmapping.service.connector.mcp;

import static org.assertj.core.api.Assertions.assertThat;

import com.visionmapping.dto.request.CommunicationMessageRequest;
import com.visionmapping.dto.request.DreamRequest;
import com.visionmapping.dto.request.GoalRequest;
import com.visionmapping.dto.request.HelperRequest;
import com.visionmapping.dto.request.ObstacleRequest;
import com.visionmapping.dto.request.PartnerRequest;
import com.visionmapping.dto.request.ReviewRequest;
import com.visionmapping.dto.request.TaskItemRequest;
import com.visionmapping.dto.request.VisionAreaRequest;
import com.visionmapping.dto.request.VisionStepRequest;
import com.visionmapping.dto.response.CommunicationMessageResponse;
import com.visionmapping.dto.response.DreamResponse;
import com.visionmapping.dto.response.GoalResponse;
import com.visionmapping.dto.response.HelperResponse;
import com.visionmapping.dto.response.ObstacleResponse;
import com.visionmapping.dto.response.PartnerResponse;
import com.visionmapping.dto.response.ReviewResponse;
import com.visionmapping.dto.response.TaskItemResponse;
import com.visionmapping.dto.response.VisionAreaResponse;
import com.visionmapping.dto.response.VisionStepResponse;
import java.lang.reflect.RecordComponent;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;

/**
 * V72.1 (FR-72.1-01 to 06, 19 to 23): the edit tools build a full request from
 * the record's current response and change only the fields Claude sent. A
 * request field missing from the response would be cleared on every edit, so
 * each one must be in the response, or listed in {@link McpRecordMerge#FILLED}
 * with the value the merge puts there.
 */
class McpRecordMergeTest {

    private static final Map<Class<?>, Class<?>> PAIRS = Map.of(
            VisionAreaRequest.class, VisionAreaResponse.class,
            DreamRequest.class, DreamResponse.class,
            GoalRequest.class, GoalResponse.class,
            VisionStepRequest.class, VisionStepResponse.class,
            TaskItemRequest.class, TaskItemResponse.class,
            ObstacleRequest.class, ObstacleResponse.class,
            HelperRequest.class, HelperResponse.class,
            PartnerRequest.class, PartnerResponse.class,
            CommunicationMessageRequest.class, CommunicationMessageResponse.class,
            ReviewRequest.class, ReviewResponse.class);

    /** V151 (FR-151-14): the day asked is the app's own; who helps, how far and the note are the person's. */
    @Test
    void helpersAreComparedByWhatThePersonSets() {
        var mapper = new tools.jackson.databind.ObjectMapper();
        var before = mapper.readTree("[{\"helperId\":1,\"helpStatus\":\"ASKED\",\"note\":null}]");
        var stamped = mapper.readTree("[{\"helperId\":1,\"helpStatus\":\"ASKED\",\"note\":null,\"askedOn\":\"2026-07-01\"}]");
        var helping = mapper.readTree("[{\"helperId\":1,\"helpStatus\":\"HELPING\",\"note\":null}]");
        assertThat(McpRecordMerge.sameField("helpers", before, stamped)).isTrue();
        assertThat(McpRecordMerge.sameField("helpers", before, helping)).isFalse();
        assertThat(McpRecordMerge.sameField("helpers", before, mapper.nullNode())).isFalse();
        assertThat(McpRecordMerge.sameField("title", before, stamped)).isFalse();
    }

    @Test
    void everyRequestFieldIsInItsResponseOrFilledByTheMerge() {
        List<String> missing = new ArrayList<>();
        PAIRS.forEach((request, response) -> {
            Set<String> answered = Arrays.stream(response.getRecordComponents()).map(RecordComponent::getName)
                    .collect(Collectors.toSet());
            for (RecordComponent component : request.getRecordComponents()) {
                String key = request.getSimpleName() + "." + component.getName();
                if (!answered.contains(component.getName()) && !McpRecordMerge.FILLED.containsKey(key)) {
                    missing.add(key);
                }
            }
        });
        assertThat(missing).as("request fields an edit would clear").isEmpty();
    }
}
