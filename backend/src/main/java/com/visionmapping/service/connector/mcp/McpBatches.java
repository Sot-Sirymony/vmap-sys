package com.visionmapping.service.connector.mcp;

import java.util.List;
import java.util.Map;
import org.jspecify.annotations.Nullable;

/** V90 (FR-90-29): the batches behind the connector's batch tools; made in {@code service.batch}. */
public interface McpBatches {

    /** One row of a saved preview; base is null for a new item. */
    record PreviewRow(McpBatchOps.Row row, McpBatchOps.@Nullable Base base) {
    }

    /** Starts a batch the person approved in Claude and answers at once with its id and counts. */
    Map<String, Object> start(List<McpBatchOps.Row> rows, @Nullable String requestId);

    /** Saves a preview as a batch, waiting a short time for its end. */
    Map<String, Object> applyPreview(String previewKey, List<PreviewRow> rows);

    Map<String, Object> get(String batchId);

    Map<String, Object> retry(String batchId);

    Map<String, Object> cancel(String batchId);
}
