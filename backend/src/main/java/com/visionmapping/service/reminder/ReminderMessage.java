package com.visionmapping.service.reminder;

import com.visionmapping.util.Copies;
import java.util.List;
import org.jspecify.annotations.Nullable;

/** V87: what one reminder says, before it becomes an email or a notification. */
public record ReminderMessage(String language, String subject, String greeting, Line lead, List<Section> sections,
        Link main, String note, @Nullable Link off) {

    public ReminderMessage {
        sections = Copies.list(sections);
    }

    /** The same message with the link that turns the reminders off. */
    ReminderMessage withOff(Link link) {
        return new ReminderMessage(language, subject, greeting, lead, sections, main, note, link);
    }

    public record Link(String label, String url) {
    }

    /** One sentence or item, with the links that belong to it. */
    public record Line(String text, List<Link> links) {

        public Line {
            links = Copies.list(links);
        }

        static Line of(String text) {
            return new Line(text, List.of());
        }

        static Line of(String text, Link link) {
            return new Line(text, List.of(link));
        }
    }

    /** Lines under an optional heading. Without a heading they read as sentences, not as a list. */
    public record Section(@Nullable String heading, List<Line> lines) {

        public Section {
            lines = Copies.list(lines);
        }
    }
}
