package com.visionmapping.excel;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Map;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellType;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.util.CellReference;
import org.jspecify.annotations.Nullable;

/**
 * Typed, forgiving access to one spreadsheet row. Wraps Apache POI so the
 * import logic never touches the library directly, and turns bad or missing
 * cells into {@link RowParseException} with a human-readable reason.
 * Messages name a column by its heading in the file; calls count from 0.
 */
class RowReader {

    private static final DataFormatter FORMATTER = new DataFormatter();

    private static final int SHOWN_VALUE = 60;
    private static final String COLUMN = "column";

    private final Row row;

    RowReader(Row row) {
        this.row = row;
    }

    /** The spreadsheet's own row number (the header is row 1). */
    int rowNumber() {
        return row.getRowNum() + 1;
    }

    /** V108 (FR-108-34): the name above a column in this file, which is what the person looks for. */
    private String heading(int column) {
        Row header = row.getSheet().getRow(0);
        String name = header == null ? "" : new RowReader(header).text(column);
        return name.isEmpty() ? CellReference.convertNumToColString(column) : name;
    }

    RowParseException wrong(String reason, int column, String value) {
        String shown = value.length() > SHOWN_VALUE ? value.substring(0, SHOWN_VALUE) + "…" : value;
        return new RowParseException(reason, Map.of(COLUMN, heading(column), "value", shown));
    }

    boolean isBlank() {
        for (int column = 0; column < row.getLastCellNum(); column++) {
            if (!text(column).isEmpty()) {
                return false;
            }
        }
        return true;
    }

    String text(int column) {
        Cell cell = row.getCell(column);
        if (cell == null) {
            return "";
        }
        if (cell.getCellType() == CellType.FORMULA) {
            return cachedValue(cell).trim();
        }
        return FORMATTER.formatCellValue(cell).trim();
    }

    /**
     * V10 (SEC-05-05): a formula is never evaluated (it could point at other
     * files or sites). The value the spreadsheet last showed is used instead,
     * as plain data.
     */
    private static String cachedValue(Cell cell) {
        return switch (cell.getCachedFormulaResultType()) {
            case STRING -> cell.getRichStringCellValue().getString();
            case NUMERIC -> FORMATTER.formatRawCellContents(cell.getNumericCellValue(),
                    cell.getCellStyle().getDataFormat(), cell.getCellStyle().getDataFormatString());
            case BOOLEAN -> cell.getBooleanCellValue() ? "TRUE" : "FALSE";
            default -> "";
        };
    }

    @Nullable
    String textOrNull(int column) {
        String value = text(column);
        return value.isEmpty() ? null : value;
    }

    String requiredText(int column) {
        String value = text(column);
        if (value.isEmpty()) {
            throw new RowParseException(ImportReasons.EMPTY, Map.of(COLUMN, heading(column)));
        }
        return value;
    }

    /**
     * A link to another row: its ID (an exported database id) or its Code
     * (such as {@code G-002}). Numbers are written without decimals and codes
     * in capitals, so "406", "406.0" and 406 match, and so do "g-002" and "G-002".
     */
    @Nullable
    String keyOrNull(int column) {
        String value = text(column);
        return value.isEmpty() ? null : key(value);
    }

    String requiredKey(int column) {
        return key(requiredText(column));
    }

    static String key(String value) {
        String trimmed = value.trim();
        try {
            double number = Double.parseDouble(trimmed);
            if (number == Math.rint(number) && !Double.isInfinite(number)) {
                return Long.toString((long) number);
            }
        } catch (NumberFormatException exception) {
            // Not a number: a code such as G-002.
        }
        return trimmed.toUpperCase(java.util.Locale.ROOT);
    }

    @Nullable
    LocalDate dateOrNull(int column) {
        String value = text(column);
        if (value.isEmpty()) {
            return null;
        }
        try {
            return LocalDate.parse(value);
        } catch (DateTimeParseException exception) {
            throw wrong(ImportReasons.NOT_A_DATE, column, value);
        }
    }

    LocalDate requiredDate(int column) {
        LocalDate value = dateOrNull(column);
        if (value == null) {
            throw new RowParseException(ImportReasons.EMPTY, Map.of(COLUMN, heading(column)));
        }
        return value;
    }

    BigDecimal decimalOrDefault(int column, BigDecimal fallback) {
        String value = text(column);
        if (value.isEmpty()) {
            return fallback;
        }
        try {
            return new BigDecimal(value);
        } catch (NumberFormatException exception) {
            throw wrong(ImportReasons.NOT_A_NUMBER, column, value);
        }
    }

    /** V134: an amount of money; empty when the cell is empty or the workbook does not have the column. */
    @Nullable
    BigDecimal amountOrNull(int column) {
        String value = text(column);
        if (value.isEmpty()) {
            return null;
        }
        try {
            BigDecimal amount = new BigDecimal(value).stripTrailingZeros();
            if (amount.signum() >= 0 && amount.scale() <= 2 && amount.precision() - amount.scale() <= 12) {
                return amount;
            }
        } catch (NumberFormatException exception) {
            throw wrong(ImportReasons.NOT_A_NUMBER, column, value);
        }
        throw wrong(ImportReasons.NOT_AN_AMOUNT, column, value);
    }

    int intOrDefault(int column, int fallback) {
        String value = text(column);
        if (value.isEmpty()) {
            return fallback;
        }
        try {
            return (int) Double.parseDouble(value);
        } catch (NumberFormatException exception) {
            throw wrong(ImportReasons.NOT_A_NUMBER, column, value);
        }
    }

    boolean bool(int column) {
        return Boolean.parseBoolean(text(column));
    }

    <E extends Enum<E>> E enumValue(Class<E> type, int column) {
        String value = requiredText(column).toUpperCase(java.util.Locale.ROOT);
        try {
            return Enum.valueOf(type, value);
        } catch (IllegalArgumentException exception) {
            throw wrong(ImportReasons.NOT_A_CHOICE, column, value);
        }
    }
}
