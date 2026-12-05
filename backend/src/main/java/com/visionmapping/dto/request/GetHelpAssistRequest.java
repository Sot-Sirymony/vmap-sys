package com.visionmapping.dto.request;

import com.visionmapping.util.Copies;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * V40 (BRD 40 section 3): one call to the Get help assistant. Only the fields
 * the mode needs are read. flowKey names one run of the dialog, for the call
 * limit before the obstacle is saved (GA-NFR-02).
 *
 * <ul>
 *   <li>DESCRIBE: description, answers; stepId and taskId when the dialog was opened from a task.</li>
 *   <li>MATCH: title, obstacleType, severity, description, stepId, taskId, or obstacleId once saved.</li>
 *   <li>REQUEST_MESSAGE: obstacleId, helperId, request, answers.</li>
 *   <li>REQUEST_TASK: obstacleId, helperId.</li>
 *   <li>FOLLOW_UP: obstacleId, helperId, sent.</li>
 *   <li>CHECK: obstacleId, helperId, request, subject, body, followUpDate, flagged, handled (no AI).</li>
 * </ul>
 */
public record GetHelpAssistRequest(
        @NotNull @Pattern(regexp = MODES) String mode,
        @NotBlank @Size(max = 64) String flowKey,
        @Positive Long obstacleId,
        @Size(max = 2000) String description,
        @Valid @Size(max = 3) List<Answer> answers,
        @Size(max = 220) String title,
        @Pattern(regexp = "KNOWLEDGE|SKILL|TIME|MONEY|MOTIVATION|PARTNER|SYSTEM|DECISION|OTHER") String obstacleType,
        @Pattern(regexp = "LOW|MEDIUM|HIGH|CRITICAL") String severity,
        @Positive Long stepId,
        @Positive Long taskId,
        @Positive Long helperId,
        @Size(max = 2000) String request,
        @Size(max = 220) String subject,
        @Size(max = 6000) String body,
        @Pattern(regexp = "\\d{4}-\\d{2}-\\d{2}") String followUpDate,
        Boolean sent,
        @Size(max = 20) List<@Size(max = 200) String> flagged,
        @Valid @Size(max = 10) List<Handled> handled) {

    public static final String MODES = "DESCRIBE|MATCH|REQUEST_MESSAGE|REQUEST_TASK|FOLLOW_UP|CHECK";

    public GetHelpAssistRequest {
        answers = Copies.list(answers);
        flagged = Copies.list(flagged);
        handled = Copies.list(handled);
    }

    /** An answer to one of the assistant's questions (D-40-7). */
    public record Answer(@NotNull @Size(max = 500) String question, @NotNull @Size(max = 2000) String answer) {
    }

    /** GA-R-10: what this run of the dialog did with one helper. */
    public record Handled(@NotNull @Positive Long helperId, @NotNull @Pattern(regexp = "MESSAGE|TASK|SKIPPED") String outcome) {
    }

    /** The answers, never null. */
    public List<Answer> answerList() {
        return answers == null ? List.of() : answers;
    }
}
