package com.visionmapping.service.connector.mcp;

import java.util.List;

/** V72.1: one group of connector tools. {@link McpToolService} lists every group's tools in order. */
public interface McpToolProvider {

    /** The group's place in the tool list: lower first. */
    int order();

    List<McpTool> tools();
}
