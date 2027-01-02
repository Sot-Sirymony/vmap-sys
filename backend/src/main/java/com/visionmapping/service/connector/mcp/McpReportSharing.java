package com.visionmapping.service.connector.mcp;

import static com.visionmapping.service.connector.mcp.McpArgs.arrayProp;
import static com.visionmapping.service.connector.mcp.McpArgs.optionalInt;
import static com.visionmapping.service.connector.mcp.McpArgs.prop;

import com.visionmapping.dto.request.CoachShareRequest;
import com.visionmapping.dto.request.ReportShareRequest;
import com.visionmapping.dto.response.ReportShareResponse;
import com.visionmapping.service.report.ReportSection;
import com.visionmapping.service.ReportActionsService;
import com.visionmapping.service.ReportCoachShareService;
import com.visionmapping.service.ReportShareService;
import com.visionmapping.service.connector.ConnectorScopes;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;

/**
 * V19 (RM-FR-46 to RM-FR-50) through the connector: read-only links to a final saved report, and sharing it with the
 * coach. The app's own services do the work, so their rules and the daily limit on links are the same. Showing a
 * report to someone needs the share links permission; stopping does not.
 */
@Component
@RequiredArgsConstructor
class McpReportSharing {

    private static final String SECTIONS = "sections";
    private static final String EXPIRES = "expires_in_days";
    private static final String SHARE_ID = "share_id";

    private final ReportShareService shares;
    private final ReportActionsService reportActions;
    private final ReportCoachShareService coachShares;
    private final McpSupport support;

    McpCatalogKind.Action[] actions() {
        Map<String, Object> sections = arrayProp("What the reader sees besides the headline figures; commentary, goal health and "
                + "what changed when left out.", ReportSection.values().length,
                Map.of("type", "string", "enum", McpArgs.names(ReportSection.values())));
        return new McpCatalogKind.Action[] {
                McpCatalogHelp.onRecord("create_link", "Makes a read-only link to a final report for someone outside VMS. Ask the "
                        + "user first.", Map.of(SECTIONS, sections, EXPIRES, prop("integer", "Optional: 7, 30 (default) or 90.")),
                        List.of(), "Undo with revoke_link.", this::createLink),
                McpCatalogHelp.onRecord("revoke_link", "Stops one of this report's links at once.",
                        Map.of(SHARE_ID, prop("integer", "The link's id, from the share_links view.")), List.of(SHARE_ID),
                        McpCatalogHelp.NOT_UNDONE, (id, in) -> shares.revoke(id, McpArgs.requiredLong(in, SHARE_ID))),
                McpCatalogHelp.onRecord("share_with_coach", "Shows a final report to the user's coach, or changes the sections "
                        + "shown. Ask the user first.", Map.of(SECTIONS, sections), List.of(), "Undo with unshare_coach.",
                        this::shareWithCoach),
                McpCatalogHelp.onRecord("unshare_coach", "Stops the coach seeing this report.", Map.of(), List.of(),
                        "Share it again with share_with_coach.", (id, in) -> coachShares.unshare(id))
        };
    }

    Object links(Long reportId) {
        return shares.list(reportId);
    }

    Object coach(Long reportId) {
        return coachShares.status(reportId);
    }

    private Object createLink(Long reportId, JsonNode in) {
        requireSharing();
        ReportShareResponse share = reportActions.share(reportId,
                support.valid(new ReportShareRequest(optionalInt(in, EXPIRES), McpCatalogGuidedKinds.sections(in))));
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("id", share.id());
        answer.put("sections", share.sections());
        answer.put("link", support.frontendUrl() + "/shared-report/" + share.token());
        answer.put("expires_at", share.expiresAt());
        answer.put("note", "Give the link to the user. It is shown only once; stop it with revoke_link.");
        return answer;
    }

    private Object shareWithCoach(Long reportId, JsonNode in) {
        requireSharing();
        return coachShares.share(reportId, support.valid(new CoachShareRequest(McpCatalogGuidedKinds.sections(in))));
    }

    private static void requireSharing() {
        if (!McpCatalog.scopeAllowed(ConnectorScopes.SHARING)) {
            throw McpToolException.notAllowed(McpCatalogGrowthKinds.NEEDS_SHARING);
        }
    }
}
