package com.visionmapping.service.connector.mcp;

import com.visionmapping.entity.ConnectorRequest;
import com.visionmapping.repository.ConnectorRequestRepository;
import com.visionmapping.service.support.EntityLookup;
import java.time.Clock;
import java.time.Duration;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.jspecify.annotations.Nullable;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.NullNode;

/**
 * V72 (FR-72-12 to FR-72-19), V72.1: every tool Claude can call on the
 * user's plan, gathered from the tool groups.
 *
 * <p>Every tool runs as the signed-in user through the same services as the
 * REST API, so the same ownership checks and business rules apply (FR-72-16,
 * BR-72-01, BR-72.1-01). Private logs are never read here (BR-72-04), and
 * obstacles are answered without their conflict and criticism fields.
 */
@Service
public class McpToolService {

    /** V90 (FR-90-30): the longest request id Claude may send. */
    static final int MAX_REQUEST_ID = 64;
    static final Duration REQUESTS_KEPT = Duration.ofHours(24);
    /** Kept apart from the ids of batch items, which are made here. */
    private static final String REQUEST_PREFIX = "rq:";
    /** These save each row on its own, so they may not run inside one transaction. */
    private static final Set<String> OWN_TRANSACTIONS = McpBatchOps.BATCH_TOOLS;
    /** A preview changes nothing. */
    private static final Set<String> NO_REQUEST_ID = Set.of(McpBatchOps.PREVIEW, "shift_dates", McpBatchOps.APPLY, McpBatchOps.START,
            McpBatchOps.RETRY, McpBatchOps.CANCEL);

    private final Map<String, McpTool> tools = new LinkedHashMap<>();
    private final ConnectorRequestRepository requests;
    private final EntityLookup lookup;
    private final ObjectMapper objectMapper;
    private final Clock clock;
    private final TransactionTemplate transaction;

    public McpToolService(List<McpToolProvider> providers, ConnectorRequestRepository requests, EntityLookup lookup,
                          ObjectMapper objectMapper, Clock clock, PlatformTransactionManager transactionManager) {
        this.requests = requests;
        this.lookup = lookup;
        this.objectMapper = objectMapper;
        this.clock = clock;
        this.transaction = new TransactionTemplate(transactionManager);
        providers.stream().sorted(Comparator.comparingInt(McpToolProvider::order))
                .flatMap(provider -> provider.tools().stream())
                .forEach(tool -> {
                    if (tools.put(tool.name(), withRequestId(tool)) != null) {
                        throw new IllegalStateException("Two connector tools are named " + tool.name());
                    }
                });
    }

    /** FR-90-30: every tool that changes something takes an optional request_id. */
    @SuppressWarnings("unchecked")
    private static McpTool withRequestId(McpTool tool) {
        if (!tool.write() || NO_REQUEST_ID.contains(tool.name())) {
            return tool;
        }
        Map<String, Object> schema = new LinkedHashMap<>(tool.inputSchema());
        Map<String, Object> properties = new LinkedHashMap<>((Map<String, Object>) schema.getOrDefault("properties", Map.of()));
        properties.put(McpBatchOps.REQUEST_ID, McpArgs.prop("string", "Optional: your own id for this change. If a call may have been lost, "
                + "send it again with the same id: the first answer comes back and nothing is changed twice (24 hours)."));
        schema.put("properties", properties);
        return new McpTool(tool.name(), tool.title(), tool.description(), schema, tool.scope(), tool.handler(), tool.altScope());
    }

    /** Every tool, in the order Claude sees them. */
    public List<McpTool> all() {
        return List.copyOf(tools.values());
    }

    @Nullable
    public McpTool find(String name) {
        return name == null ? null : tools.get(name);
    }

    /**
     * Runs one tool in one transaction: a refused write changes nothing
     * (NFR-72.1-02). V90: the batch tools save each row in its own transaction.
     * Business-rule errors pass through for the caller to answer as tool errors.
     */
    public Object call(McpTool tool, JsonNode arguments) {
        JsonNode input = arguments == null || arguments.isNull() ? NullNode.getInstance() : arguments;
        // V147 (FR-147-01): nothing is dropped in silence. The rows of a background batch are checked one by one.
        if (McpBatchOps.START.equals(tool.name())) {
            McpInputCheck.checkTop(tool, input);
        } else {
            McpInputCheck.check(tool, input);
        }
        if (OWN_TRANSACTIONS.contains(tool.name())) {
            return tool.handler().apply(input);
        }
        String requestId = tool.write() && !NO_REQUEST_ID.contains(tool.name()) ? McpArgs.optionalText(input, McpBatchOps.REQUEST_ID) : null;
        if (requestId == null) {
            return transaction.execute(status -> tool.handler().apply(input));
        }
        if (requestId.length() > MAX_REQUEST_ID) {
            throw new McpToolException("request_id has at most " + MAX_REQUEST_ID + " characters.");
        }
        try {
            return transaction.execute(status -> once(tool, input, requestId));
        } catch (DataIntegrityViolationException twice) {
            // The same request came twice at once: the other one has just saved its answer.
            return transaction.execute(status -> earlier(tool, requestId).orElseThrow(() -> twice));
        }
    }

    private Object once(McpTool tool, JsonNode input, String requestId) {
        Optional<Object> before = earlier(tool, requestId);
        if (before.isPresent()) {
            return before.get();
        }
        // Saved first: a second call with this id waits here until this one is done, then finds its answer.
        ConnectorRequest request = requests.saveAndFlush(ConnectorRequest.builder().userId(lookup.userId()).requestId(requestId)
                .tool(tool.name()).createdAt(clock.instant()).build());
        Object answer = BatchCallContext.run(new BatchCallContext.Call(null, REQUEST_PREFIX + requestId, change -> { }),
                () -> tool.handler().apply(input));
        request.setAnswer(objectMapper.writeValueAsString(answer));
        return answer;
    }

    private Optional<Object> earlier(McpTool tool, String requestId) {
        ConnectorRequest before = requests.findByUserIdAndRequestId(lookup.userId(), requestId).orElse(null);
        if (before == null) {
            return Optional.empty();
        }
        if (before.getCreatedAt().isBefore(clock.instant().minus(REQUESTS_KEPT))) {
            requests.delete(before);
            requests.flush();
            return Optional.empty();
        }
        if (!before.getTool().equals(tool.name())) {
            throw new McpToolException("This request_id was already used for " + before.getTool() + ". Use a new one.");
        }
        return Optional.of(objectMapper.readTree(before.getAnswer()));
    }
}
