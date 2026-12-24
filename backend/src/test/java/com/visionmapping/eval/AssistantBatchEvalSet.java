package com.visionmapping.eval;

import java.io.IOException;
import java.io.InputStream;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import org.jspecify.annotations.Nullable;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

/** V90 (FR-90-40): the assistant's batch test set in src/test/resources/assistant-batch-eval/cases.json. */
record AssistantBatchEvalSet(String about, List<Case> cases) {

    private static final ObjectMapper JSON = new ObjectMapper();

    /** One change a careful reply asks for: a tool with its input. */
    record Call(String tool, Map<String, Object> input) {
    }

    /** How many of the asked items end up saved, already there, refused in the table, or failed after approval. */
    record Expect(int saved, int skipped, int refused, int failed) {
    }

    /** A change made by hand after the approval. */
    record Edit(String item, int due) {
    }

    record Case(String id, String name, String message, int asked, List<String> permissions, int lookups, List<Call> calls,
                List<Map<String, Object>> rows, Expect expect, @Nullable Edit editBeforeRun) {

        /** The calls of the reply with codes and dates filled in; rows go in one preview call. */
        List<Call> filled(Map<String, String> codes, LocalDate today) {
            List<Call> asked = rows.isEmpty() ? calls : List.of(new Call("preview_plan_changes", Map.of("changes", rows)));
            return JSON.readValue(AssistantEvalSet.fill(JSON.writeValueAsString(asked), codes, today),
                    new TypeReference<List<Call>>() { });
        }
    }

    static AssistantBatchEvalSet load() throws IOException {
        try (InputStream in = AssistantBatchEvalSet.class.getResourceAsStream("/assistant-batch-eval/cases.json")) {
            return JSON.readValue(in, AssistantBatchEvalSet.class);
        }
    }
}
