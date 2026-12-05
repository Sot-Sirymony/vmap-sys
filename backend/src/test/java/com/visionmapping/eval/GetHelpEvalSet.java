package com.visionmapping.eval;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import java.util.Map;

/** V40 (BRD 40 section 6): the fixed cases in src/test/resources/get-help-eval/cases.json. */
record GetHelpEvalSet(String about, Map<String, Map<String, Plan>> plans, List<Helper> helpers, List<Partner> partners,
                      List<Case> cases) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Plan(String dream, String goal, Map<String, String> steps) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Helper(String key, String name, String kind, String category, String details, String partner) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Partner(String key, String name, String role, String supportType) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Case(String id, String language, String kind, String plan, String description, Expect expect, Message message) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Expect(List<String> types, List<String> severities, String step, boolean questions, List<String> goodHelpers) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Message(String helper, String request, List<String> mustNot) {
    }

    static GetHelpEvalSet load() throws IOException {
        try (InputStream in = GetHelpEvalSet.class.getResourceAsStream("/get-help-eval/cases.json")) {
            return new ObjectMapper().readValue(in, GetHelpEvalSet.class);
        }
    }
}
