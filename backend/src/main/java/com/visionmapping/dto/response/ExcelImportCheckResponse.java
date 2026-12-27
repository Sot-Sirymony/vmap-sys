package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.util.List;
import java.util.Map;

/**
 * V108 (FR-108-31, FR-110-06, FR-110-07): what an import would do, before
 * anything is added: with the rows that are in the plan already left out, and
 * with them added again. A file that cannot be imported has only problems.
 */
public record ExcelImportCheckResponse(Outcome leaveOut, Outcome addAgain) {

    /** The numbers the import itself gives afterwards, for one of the two choices. */
    public record Outcome(int toAdd, int skipped, int alreadyThere, Map<String, Integer> toAddBySheet, Map<String, Integer> alreadyThereBySheet,
                          List<ImportRemark> problems, List<ImportRemark> remarks) {

        public Outcome {
            toAddBySheet = Copies.map(toAddBySheet);
            alreadyThereBySheet = Copies.map(alreadyThereBySheet);
            problems = Copies.list(problems);
            remarks = Copies.list(remarks);
        }
    }
}
