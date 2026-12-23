package com.visionmapping.dto.response;

import com.visionmapping.util.Copies;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * V87 (FR-87-31): tomorrow's morning message as it would look now. nothing is
 * true when nothing would be sent. The buttons are words only; they have no link.
 */
public record ReminderExampleResponse(boolean nothing, String language, @Nullable String subject, @Nullable String greeting,
        @Nullable String lead, List<Section> sections, @Nullable String main) {

    public ReminderExampleResponse {
        sections = Copies.list(sections);
    }

    public record Section(@Nullable String heading, List<Line> lines) {

        public Section {
            lines = Copies.list(lines);
        }
    }

    public record Line(String text, List<String> buttons) {

        public Line {
            buttons = Copies.list(buttons);
        }
    }
}
