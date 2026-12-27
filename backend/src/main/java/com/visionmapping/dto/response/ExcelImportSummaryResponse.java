package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.util.List;
import java.util.Map;
import org.jspecify.annotations.Nullable;

public record ExcelImportSummaryResponse(
        int createdRecords,
        int skippedRecords,
        Map<String, Integer> rowsBySheet,
        // The problems below as English sentences, for programs that read them as text.
        List<String> validationErrors,
        // V17 BL-FR-41: rows that were imported but need attention, such as
        // obstacles that are not on a step yet. Never a reason to skip a row.
        List<String> warnings,
        // Path of the automatic export snapshot saved before the import ran
        // (BRD C-7); null when the import never started.
        @Nullable String backupFile,
        // V108 (FR-108-31): rows left out because the plan has them.
        int alreadyThere,
        // V108 (FR-108-34): the reasons and remarks to translate, with sheet and row.
        List<ImportRemark> problems,
        List<ImportRemark> remarks,
        // V108 (FR-108-33): undoes this import for 7 days; null when it added nothing.
        @Nullable Long importId
) {

    public ExcelImportSummaryResponse {
        rowsBySheet = Copies.map(rowsBySheet);
        validationErrors = Copies.list(validationErrors);
        warnings = Copies.list(warnings);
        problems = Copies.list(problems);
        remarks = Copies.list(remarks);
    }

    /** What the check of the same file promised, now done. */
    public static ExcelImportSummaryResponse of(ExcelImportCheckResponse.Outcome outcome, String backupFile, @Nullable Long importId) {
        return new ExcelImportSummaryResponse(outcome.toAdd(), outcome.skipped(), outcome.toAddBySheet(), inEnglish(outcome.problems()),
                inEnglish(outcome.remarks()), backupFile, outcome.alreadyThere(), outcome.problems(), outcome.remarks(), importId);
    }

    /** Nothing was imported, for a reason that is about the whole file. */
    public static ExcelImportSummaryResponse refused(ImportRemark reason) {
        return new ExcelImportSummaryResponse(0, 0, Map.of(), List.of(reason.inEnglish()), List.of(), null, 0, List.of(reason), List.of(), null);
    }

    private static List<String> inEnglish(List<ImportRemark> remarks) {
        return remarks.stream().map(ImportRemark::inEnglish).toList();
    }
}
