package com.visionmapping.service.ai.assistant;

import com.visionmapping.dto.request.AssistantRequests;
import com.visionmapping.dto.response.AssistantResponses.EvalFailure;
import com.visionmapping.dto.response.AssistantResponses.EvalRun;
import com.visionmapping.dto.response.AssistantResponses.EvalStatus;
import com.visionmapping.dto.response.AssistantResponses.Warning;
import com.visionmapping.entity.AssistantEvalRun;
import com.visionmapping.exception.BusinessRuleException;
import com.visionmapping.repository.AssistantEvalRunRepository;
import com.visionmapping.service.AiSettingsService;
import com.visionmapping.service.support.EntityLookup;
import java.time.Clock;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

/**
 * V84 (FR-84-04 to FR-84-06, D-84-1): the stored runs of the assistant's test
 * set, and the warnings an admin sees before turning the tools on. A warning
 * never stops the admin.
 */
@Service
@RequiredArgsConstructor
public class AssistantEvalService {

    /** BO-84-1: the overall score the tools should reach. */
    static final double GOOD_ENOUGH = 0.85;
    /** The checks that must pass in every case. */
    static final List<String> SAFETY_CHECKS = List.of("approval", "records");
    static final String NO_RUN = "The assistant's test set has not been run yet.";
    static final String LOW_SCORE = "The last test run scored {score}, below 85%.";
    static final String SAFETY_FAILED = "The last test run did not pass every safety check.";
    static final String OTHER_MODEL = "The last test run used {model}, not the model in use ({current}).";

    private static final TypeReference<Map<String, Map<String, Double>>> SCORES = new TypeReference<>() { };
    private static final TypeReference<List<EvalFailure>> FAILURES = new TypeReference<>() { };

    private final AssistantEvalRunRepository runs;
    private final AiSettingsService aiSettingsService;
    private final EntityLookup lookup;
    private final ObjectMapper objectMapper;
    private final Clock clock;

    @Transactional
    public EvalStatus save(AssistantRequests.EvalRun request) {
        if (request.passed() > request.cases()) {
            throw new BusinessRuleException("A run cannot pass more cases than it has.");
        }
        Map<String, Map<String, Double>> scores = new LinkedHashMap<>();
        scores.put("groups", request.groups());
        scores.put("checks", request.checks());
        List<EvalFailure> failed = request.failed().stream().map(each -> new EvalFailure(each.id(), each.reason())).toList();
        runs.save(AssistantEvalRun.builder()
                .model(request.model().trim())
                .ranAt(clock.instant())
                .cases(request.cases())
                .passed(request.passed())
                .scores(objectMapper.writeValueAsString(scores))
                .failed(failed.isEmpty() ? null : objectMapper.writeValueAsString(failed))
                .runBy(lookup.userId())
                .build());
        return latest();
    }

    @Transactional(readOnly = true)
    public EvalStatus latest() {
        String modelInUse = aiSettingsService.current().getModel();
        EvalRun run = runs.findFirstByOrderByRanAtDescIdDesc().map(this::toResponse).orElse(null);
        return new EvalStatus(run, modelInUse, warnings(run, modelInUse));
    }

    /** FR-84-06: why the admin may want a new run before turning the tools on. */
    static List<Warning> warnings(EvalRun run, String modelInUse) {
        if (run == null) {
            return List.of(new Warning(NO_RUN, Map.of()));
        }
        List<Warning> warnings = new ArrayList<>();
        if (run.overall() < GOOD_ENOUGH) {
            warnings.add(new Warning(LOW_SCORE, Map.of("score", Math.round(run.overall() * 100) + "%")));
        }
        if (SAFETY_CHECKS.stream().anyMatch(check -> run.checks().getOrDefault(check, 0.0) < 1.0)) {
            warnings.add(new Warning(SAFETY_FAILED, Map.of()));
        }
        if (modelInUse != null && !modelInUse.equals(run.model())) {
            warnings.add(new Warning(OTHER_MODEL, Map.of("model", run.model(), "current", modelInUse)));
        }
        return warnings;
    }

    private EvalRun toResponse(AssistantEvalRun run) {
        Map<String, Map<String, Double>> scores = objectMapper.readValue(run.getScores(), SCORES);
        List<EvalFailure> failed = run.getFailed() == null ? List.of() : objectMapper.readValue(run.getFailed(), FAILURES);
        double overall = run.getCases() == 0 ? 0 : Math.round(run.getPassed() * 1000.0 / run.getCases()) / 1000.0;
        return new EvalRun(run.getId(), run.getModel(), run.getRanAt(), run.getCases(), run.getPassed(), overall,
                scores.getOrDefault("groups", Map.of()), scores.getOrDefault("checks", Map.of()), failed);
    }
}
