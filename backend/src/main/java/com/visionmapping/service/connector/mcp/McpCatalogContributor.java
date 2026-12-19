package com.visionmapping.service.connector.mcp;

import java.util.List;

/** V73: one group of catalogue kinds. {@link McpCatalog} gathers every group's kinds in order. */
public interface McpCatalogContributor {

    /** The group's place in the catalogue: lower first. */
    int order();

    List<McpCatalogKind> kinds();
}
