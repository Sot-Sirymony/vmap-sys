package com.visionmapping.excel;

/**
 * V108 (FR-108-34): why a row was left out, as sentences. The app shows them in
 * the language of the person, so each sentence has the same text as a Khmer
 * text key; the values in braces go in after the translation. A frontend test
 * reads this file and fails when a sentence has no Khmer text.
 */
final class ImportReasons {

    static final String EMPTY = "\"{column}\" is empty.";
    static final String TOO_LONG = "\"{column}\" is too long. It can have at most {max} characters.";
    static final String NOT_VALID = "\"{column}\" is not valid.";
    static final String NOT_A_DATE = "\"{value}\" in \"{column}\" is not a date. Write it as 2026-12-31.";
    static final String NOT_AN_AMOUNT = "\"{value}\" in \"{column}\" is not an amount of money. Use dollars with at most two decimals, or whole riel.";
    static final String NOT_A_NUMBER = "\"{value}\" in \"{column}\" is not a number.";
    static final String NOT_A_CHOICE = "\"{value}\" is not one of the choices for \"{column}\".";
    static final String LINK_START = "A link must start with http:// or https://.";
    static final String NO_PARENT = "{key} on the {sheet} sheet was not added, so this row has no place. Use the ID or Code of a row on that sheet.";
    static final String BLOCKED_NEEDS_REASON = "A blocked task needs a blocker: write what it is waiting for.";
    static final String PROGRESS_RANGE = "The progress must be between 0 and 100.";
    static final String START_AFTER_TARGET = "The start date is after the target date.";
    static final String DREAM_NEEDS_WHY = "A dream that is more than an idea needs a text in \"Why Important\".";
    static final String CLOSED_OBSTACLE = "A resolved or accepted obstacle needs more than this file holds. Add it in the app.";
    static final String TOO_MANY_HELPERS = "An obstacle can have at most {max} helpers.";
    static final String HELPER_TWICE = "This helper is on the obstacle already.";

    static final String MISSING_SHEET = "This sheet is missing.";
    static final String MISSING_HEADER = "The row with the column names is missing.";

    static final String ONLY_XLSX = "Only .xlsx workbooks can be imported.";
    static final String NOT_READABLE = "This file is not a readable .xlsx workbook.";
    static final String HAS_MACROS = "Workbooks with macros cannot be imported. Save it as a plain .xlsx workbook and try again.";
    static final String TOO_MANY_SHEETS = "This workbook has more than {max} sheets.";
    static final String TOO_MANY_ROWS = "The sheet \"{sheet}\" has more than {max} rows.";
    static final String NO_BACKUP = "Import aborted: unable to save the automatic backup snapshot.";

    static final String NEEDS_A_STEP = "Without a step or task: {count}. Choose a step for each on the Obstacles page.";
    static final String TASK_LEFT_OUT = "Its task was not added, so it goes on its step.";
    static final String STEP_AND_TASK_DISAGREE = "Its Step ID and Task ID disagree; it goes on the task.";

    private ImportReasons() {
    }
}
