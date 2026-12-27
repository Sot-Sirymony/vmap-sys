package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.util.Map;
import org.jspecify.annotations.Nullable;

/**
 * V108 (FR-108-34): one thing to say about a workbook. {@code message} is an
 * English sentence with names in braces, which the app translates before it
 * puts {@code values} in. A remark about the whole file has no sheet or row.
 */
public record ImportRemark(@Nullable String sheet, @Nullable Integer row, String message, Map<String, String> values) {

    public ImportRemark {
        values = Copies.map(values);
    }

    /** The whole sentence in English, with its place: "Tasks row 5: "Title" is empty." */
    public String inEnglish() {
        String text = message;
        for (Map.Entry<String, String> value : values.entrySet()) {
            text = text.replace("{" + value.getKey() + "}", value.getValue());
        }
        if (sheet == null) {
            return text;
        }
        return (row == null ? sheet : sheet + " row " + row) + ": " + text;
    }
}
