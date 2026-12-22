package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.jspecify.annotations.Nullable;

/** V83: what the assistant with tools sends back besides its words. */
public final class AssistantResponses {

    private AssistantResponses() {
    }

    /**
     * FR-83-19: one thing the assistant looked up or tried, in words. label is
     * one of a fixed set of English phrases the app translates; tool names are
     * never shown (FR-83-24). status is RAN, REFUSED or PENDING.
     */
    public record ToolLine(String label, String group, String status, List<String> codes) {
        public ToolLine {
            codes = Copies.list(codes);
        }
    }

    /** FR-83-08: one field of a change: its name and the value before and after. */
    public record Field(String name, @Nullable String before, @Nullable String after) {
    }

    /**
     * FR-83-08, FR-83-09: a change waiting for the person's approval. kind is
     * CHANGE (one item, with fields) or PREVIEW (a table of rows from a preview).
     */
    public record Approval(Long callId, String kind, String title, @Nullable String itemCode, @Nullable String itemTitle,
                           List<Field> fields, List<Map<String, Object>> rows, Instant expiresAt) {
        public Approval {
            fields = Copies.list(fields);
            rows = Copies.list(rows);
        }
    }

    /** FR-83-12: a change the assistant made after approval, with the change log entry Undo uses. */
    public record ChangeDone(Long callId, @Nullable Long changeId, String text) {
    }

    /**
     * FR-83-01 to FR-83-24: the assistant's part of one reply. needsPermission
     * names the Account → AI box the person would have to tick, or is null.
     */
    public record AssistantTurn(List<ToolLine> toolCalls, List<Approval> approvals, List<ChangeDone> changes,
                                boolean stoppedAtLimit, @Nullable String needsPermission,
                                // FR-83-20: the app page of each item code in the reply, the lines and the cards.
                                Map<String, String> links) {
        public AssistantTurn {
            toolCalls = Copies.list(toolCalls);
            approvals = Copies.list(approvals);
            changes = Copies.list(changes);
            links = Copies.map(links);
        }
    }

    /**
     * FR-83-09: the answer to Approve or Not this. status is APPROVED, DECLINED,
     * EXPIRED or FAILED; message says why when nothing was done. turn is the
     * assistant's next reply once every change of its message is answered.
     */
    public record ApprovalResult(Long callId, String status, @Nullable String message, @Nullable ChangeDone change,
                                 @Nullable AiChatTurnResponse turn) {
    }

    /** D-83-5, FR-83-15: the six boxes under Account → AI → What the assistant may do. */
    public record Permissions(boolean seePlan, boolean changeItems, boolean archive, boolean reflections,
                              boolean sharing, boolean criticism, boolean toolsOn) {
    }

    /** FR-83-28: how the assistant's tools are used; groups with fewer than 5 people are left out. */
    public record Metrics(int days, long messages, long toolMessages, Map<String, Long> callsByGroup, long approved,
                          long declined, long expired, long undone, double callsPerToolMessage,
                          double approvalRate) {
        public Metrics {
            callsByGroup = Copies.map(callsByGroup);
        }
    }
}
