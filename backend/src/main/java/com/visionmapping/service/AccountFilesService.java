package com.visionmapping.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.visionmapping.service.support.PdfFonts;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * V66 (GS-FR-33, GS-NFR-07): every record of the user's data export as a zip
 * of CSV files (one per kind of record) and as one readable PDF. Both are built
 * from the same export as the JSON download, so they hold every table it holds,
 * the V66 ones included, and never more.
 */
@Service
@RequiredArgsConstructor
public class AccountFilesService {

    /** Spreadsheet programs run a cell that starts like a formula; such a value is written with a leading quote. */
    private static final String FORMULA_TRIGGERS = "=+-@\t\r";
    private static final String NESTED_PREFIX = "growth.";

    private final AccountService accountService;
    private final ObjectMapper objectMapper;
    private final PdfFonts pdfFonts;

    /** One CSV per list in the export, named after it; single records (such as the account) become one-row files. */
    public byte[] csvZip() {
        Map<String, List<JsonNode>> sections = sections();
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(output, StandardCharsets.UTF_8)) {
            for (Map.Entry<String, List<JsonNode>> section : sections.entrySet()) {
                zip.putNextEntry(new ZipEntry(section.getKey() + ".csv"));
                zip.write(csv(section.getValue()).getBytes(StandardCharsets.UTF_8));
                zip.closeEntry();
            }
        } catch (IOException exception) {
            throw new IllegalStateException("Unable to build the CSV export.", exception);
        }
        return output.toByteArray();
    }

    /** Every record, section by section, as "field: value" lines. Khmer text prints. */
    public byte[] pdf() {
        Map<String, List<JsonNode>> sections = sections();
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        Document document = new Document(PageSize.A4, 48, 48, 48, 48);
        try {
            com.lowagie.text.pdf.PdfWriter.getInstance(document, output);
            document.open();
            document.addTitle("My Vision Mapping records");
            document.add(new Paragraph(pdfFonts.phrase("My Vision Mapping records", pdfFonts.getTitle())));
            for (Map.Entry<String, List<JsonNode>> section : sections.entrySet()) {
                Paragraph heading = new Paragraph(pdfFonts.phrase(title(section.getKey()) + " (" + section.getValue().size() + ")",
                        pdfFonts.getHeading()));
                heading.setSpacingBefore(14);
                document.add(heading);
                for (JsonNode record : section.getValue()) {
                    Paragraph lines = new Paragraph();
                    lines.setSpacingBefore(6);
                    for (Map.Entry<String, JsonNode> field : record.properties()) {
                        String text = cell(field.getValue());
                        if (!text.isEmpty()) {
                            lines.add(pdfFonts.phrase(field.getKey() + ": " + text + "\n", pdfFonts.getBody()));
                        }
                    }
                    document.add(lines);
                }
            }
        } catch (DocumentException exception) {
            throw new IllegalStateException("Unable to build the PDF export.", exception);
        } finally {
            document.close();
        }
        return output.toByteArray();
    }

    /** The export's lists by name, in its own order; the V66 "growth" group is opened into its lists. */
    Map<String, List<JsonNode>> sections() {
        JsonNode root = objectMapper.valueToTree(accountService.exportData());
        Map<String, List<JsonNode>> sections = new LinkedHashMap<>();
        for (Map.Entry<String, JsonNode> field : root.properties()) {
            if ("growth".equals(field.getKey()) && field.getValue().isObject()) {
                for (Map.Entry<String, JsonNode> list : field.getValue().properties()) {
                    sections.put(NESTED_PREFIX + list.getKey(), records(list.getValue()));
                }
            } else {
                sections.put(field.getKey(), records(field.getValue()));
            }
        }
        return sections;
    }

    private static List<JsonNode> records(JsonNode node) {
        List<JsonNode> records = new ArrayList<>();
        if (node.isArray()) {
            node.forEach(records::add);
        } else if (node.isObject()) {
            records.add(node);
        }
        return records;
    }

    static String csv(List<JsonNode> records) {
        Set<String> columns = new LinkedHashSet<>();
        for (JsonNode record : records) {
            record.fieldNames().forEachRemaining(columns::add);
        }
        StringBuilder text = new StringBuilder();
        text.append(String.join(",", columns.stream().map(AccountFilesService::quoted).toList())).append("\r\n");
        for (JsonNode record : records) {
            List<String> cells = new ArrayList<>();
            for (String column : columns) {
                cells.add(quoted(safe(cell(record.get(column)))));
            }
            text.append(String.join(",", cells)).append("\r\n");
        }
        return text.toString();
    }

    /** Text as it is; a list or record nested in a record as compact JSON; nothing for null. */
    private static String cell(JsonNode value) {
        if (value == null || value.isNull() || value.isMissingNode()) {
            return "";
        }
        return value.isValueNode() ? value.asText() : value.toString();
    }

    private static String safe(String value) {
        return !value.isEmpty() && FORMULA_TRIGGERS.indexOf(value.charAt(0)) >= 0 ? "'" + value : value;
    }

    private static String quoted(String value) {
        return "\"" + value.replace("\"", "\"\"") + "\"";
    }

    /** "growth.dailyEntries" → "Daily entries". */
    static String title(String key) {
        String name = key.startsWith(NESTED_PREFIX) ? key.substring(NESTED_PREFIX.length()) : key;
        String spaced = name.replaceAll("([a-z])([A-Z])", "$1 $2").toLowerCase(java.util.Locale.ROOT);
        return spaced.isEmpty() ? spaced : Character.toUpperCase(spaced.charAt(0)) + spaced.substring(1);
    }
}
