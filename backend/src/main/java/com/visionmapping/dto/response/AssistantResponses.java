package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.jspecify.annotations.Nullable;

/** V83 and V84: what the assistant with tools sends back besides its words. */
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
                           List<Field> fields, List<Map<String, Object>> rows, Instant expiresAt,
                           // V84 (FR-84-10, FR-84-11): one change that is not an archive or restore, so Approve all may take it.
                           boolean canApproveAll,
                           // V84 (FR-84-22): the page's rules this change breaks, in words; blocked when one is a Must.
                           List<Warning> problems, boolean blocked) {
        public Approval {
            fields = Copies.list(fields);
            rows = Copies.list(rows);
            problems = Copies.list(problems);
        }
    }

    /**
     * FR-83-12: a change the assistant made after approval, with the change log
     * entry Undo uses. V84 (FR-84-08): undone is true once it was undone.
     */
    public record ChangeDone(Long callId, @Nullable Long changeId, String text, boolean undone) {
    }

    /**
     * V84 (FR-84-08): a card that was answered without a change: status is
     * DECLINED, EXPIRED or FAILED, and text says it in words.
     */
    public record Answered(Long callId, String status, String text) {
    }

    /** V84 (FR-84-14, FR-84-21): a form field the assistant filled in; nothing is saved until the person saves. */
    public record Fill(String field, String value) {
    }

    /**
     * FR-83-01 to FR-83-24: the assistant's part of one reply. needsPermission
     * names the Account → AI box the person would have to tick, or is null.
     */
    public record AssistantTurn(List<ToolLine> toolCalls, List<Approval> approvals, List<ChangeDone> changes,
                                boolean stoppedAtLimit, @Nullable String needsPermission,
                                // FR-83-20: the app page of each item code in the reply, the lines and the cards.
                                Map<String, String> links,
                                // V84 (FR-84-08): cards answered without a change, shown again after a reload.
                                List<Answered> answered,
                                // V84 (FR-84-14, FR-84-21): the form fields this reply filled in.
                                List<Fill> fills,
                                // V90 (FR-90-07): the table of changes this reply planned, if any.
                                PlanBatchResponses.@Nullable PlanBatchView batch) {
        public AssistantTurn(List<ToolLine> toolCalls, List<Approval> approvals, List<ChangeDone> changes, boolean stoppedAtLimit,
                             @Nullable String needsPermission, Map<String, String> links, List<Answered> answered, List<Fill> fills) {
            this(toolCalls, approvals, changes, stoppedAtLimit, needsPermission, links, answered, fills, null);
        }

        public AssistantTurn withBatch(PlanBatchResponses.@Nullable PlanBatchView other) {
            return new AssistantTurn(toolCalls, approvals, changes, stoppedAtLimit, needsPermission, links, answered, fills, other);
        }

        public AssistantTurn {
            toolCalls = Copies.list(toolCalls);
            approvals = Copies.list(approvals);
            changes = Copies.list(changes);
            links = Copies.map(links);
            answered = Copies.list(answered);
            fills = Copies.list(fills);
        }
    }

    /** V84 (FR-84-10): the answers to Approve all, in order, and the reply once every card is answered. */
    public record ApproveAllResult(List<ApprovalResult> results, @Nullable AiChatTurnResponse turn) {
        public ApproveAllResult {
            results = Copies.list(results);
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
                          double approvalRate,
                          // V84 (FR-84-28): undone / approved, calls by CHAT, PAGE and REVIEW, reviews done with the assistant,
                          // and the same figures per cohort; a mode or cohort with fewer than 5 people is left out.
                          double undoRate, Map<String, Long> callsByMode, long reviews, List<CohortMetrics> byCohort) {
        public Metrics {
            callsByGroup = Copies.map(callsByGroup);
            callsByMode = Copies.map(callsByMode);
            byCohort = Copies.list(byCohort);
        }
    }

    /** V84 (FR-84-28): one cohort's use of the assistant. */
    public record CohortMetrics(String cohort, long people, long toolMessages, long approved, double approvalRate,
                                double undoRate) {
    }

    /** V84 (FR-84-05): one stored run of the test set. overall is passed / cases. */
    public record EvalRun(Long id, String model, Instant ranAt, int cases, int passed, double overall,
                          Map<String, Double> groups, Map<String, Double> checks, List<EvalFailure> failed) {
        public EvalRun {
            groups = Copies.map(groups);
            checks = Copies.map(checks);
            failed = Copies.list(failed);
        }
    }

    /** V84 (FR-84-05): a failed case, by id, and why. */
    public record EvalFailure(String id, String reason) {
    }

    /** V84 (FR-84-06): a warning in words; text is a fixed English phrase the app translates. */
    public record Warning(String text, Map<String, String> params) {
        public Warning {
            params = Copies.map(params);
        }
    }

    /**
     * V84 (FR-84-05, FR-84-06): the last run, if any, and the warnings the
     * admin sees before turning the tools on. modelInUse is the AI settings model.
     */
    public record EvalStatus(@Nullable EvalRun run, String modelInUse, List<Warning> warnings) {
        public EvalStatus {
            warnings = Copies.list(warnings);
        }
    }
}
