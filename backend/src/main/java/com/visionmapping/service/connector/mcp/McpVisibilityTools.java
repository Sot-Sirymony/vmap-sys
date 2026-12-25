package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.prop;
import static com.visionmapping.service.connector.mcp.McpArgs.requiredText;
import static com.visionmapping.service.connector.mcp.McpArgs.schema;
import static com.visionmapping.service.connector.mcp.McpTool.write;

import com.visionmapping.dto.response.VisibilityResponse;
import com.visionmapping.entity.enums.ArchivedKind;
import com.visionmapping.service.VisibilityService;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/** V102.1: the eye icon for Claude. It is a write tool, so the person approves each call. */
@Component
@RequiredArgsConstructor
class McpVisibilityTools implements McpToolProvider {

    private final VisibilityService visibility;
    private final McpSupport support;

    @Override
    public int order() {
        return 45;
    }

    @Override
    public List<McpTool> tools() {
        return List.of(write("set_visibility", "Show or hide an item",
                "Hides or shows a vision area, dream, goal, step or task. Hiding takes it and everything under it off the app's "
                        + "lists and changes nothing about the work; it is not an archive. Ask the user before calling.",
                schema(Map.of("item", prop("string", "The item's code, such as D-007 or T-002."),
                        "hidden", prop("boolean", "true hides it, false shows it.")), List.of("item", "hidden")),
                this::set));
    }

    private Object set(JsonNode args) {
        String code = requiredText(args, "item");
        if (!args.path("hidden").isBoolean()) {
            throw new McpToolException("Give hidden as true or false.");
        }
        McpRecords.Found found = support.records().findByCode(code);
        ArchivedKind kind = switch (found.kind()) {
            case AREA -> ArchivedKind.VISION_AREA;
            case DREAM -> ArchivedKind.DREAM;
            case GOAL -> ArchivedKind.GOAL;
            case STEP -> ArchivedKind.STEP;
            case TASK -> ArchivedKind.TASK;
            default -> throw new McpToolException("Only a vision area, dream, goal, step or task can be hidden.");
        };
        long id = ((Number) support.summary(found.kind(), found.record()).get("id")).longValue();
        VisibilityResponse done = visibility.setHidden(kind, id, args.get("hidden").asBoolean());
        return Map.of("item", code, "hidden", done.hidden(), "dreams_under", done.dreams(), "goals_under", done.goals(),
                "steps_under", done.steps(), "tasks_under", done.tasks());
    }
}
