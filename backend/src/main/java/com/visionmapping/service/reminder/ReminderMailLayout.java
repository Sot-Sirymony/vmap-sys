package com.visionmapping.service.reminder;

import com.visionmapping.service.mail.ReminderMail;
import com.visionmapping.service.reminder.ReminderMessage.Line;
import com.visionmapping.service.reminder.ReminderMessage.Link;
import com.visionmapping.service.reminder.ReminderMessage.Section;
import org.jspecify.annotations.Nullable;
import org.springframework.web.util.HtmlUtils;

/**
 * V87 (FR-87-07): a reminder as an email. One solid button, a plain text part
 * with the same words and links, no picture from outside and nothing that
 * tells us the email was opened. Styles are inline because mail programs drop
 * style sheets; the colours are DESIGN.md's.
 */
final class ReminderMailLayout {

    private static final String FONT = "font-family:'Segoe UI','Noto Sans Khmer','Khmer OS','Khmer Sangam MN',Arial,sans-serif;";
    private static final String TEXT = "color:#1B1F24;font-size:16px;line-height:1.6;";
    private static final String LINK = "color:#0F6CBD;display:inline-block;padding:10px 16px 10px 0;";

    private ReminderMailLayout() {
    }

    static ReminderMail render(ReminderMessage message, @Nullable String unsubscribeUrl) {
        return new ReminderMail(message.subject(), text(message), html(message), unsubscribeUrl);
    }

    private static String text(ReminderMessage message) {
        StringBuilder out = new StringBuilder(message.greeting()).append("\n\n").append(message.lead().text()).append('\n');
        textLinks(out, message.lead(), "");
        for (Section section : message.sections()) {
            out.append('\n');
            boolean list = section.heading() != null;
            if (list) {
                out.append(section.heading()).append('\n');
            }
            for (Line line : section.lines()) {
                out.append(list ? "- " : "").append(line.text()).append('\n');
                textLinks(out, line, list ? "  " : "");
            }
        }
        out.append('\n').append(textLink(message.main())).append("\n\n").append(message.note()).append('\n');
        if (message.off() != null) {
            out.append(textLink(message.off())).append('\n');
        }
        return out.toString();
    }

    private static void textLinks(StringBuilder out, Line line, String indent) {
        line.links().forEach(link -> out.append(indent).append(textLink(link)).append('\n'));
    }

    private static String textLink(Link link) {
        return link.label() + ": " + link.url();
    }

    private static String html(ReminderMessage message) {
        StringBuilder out = new StringBuilder();
        out.append("<!DOCTYPE html><html lang=\"").append(message.language()).append("\"><head><meta charset=\"utf-8\">")
                .append("<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>")
                .append(escape(message.subject())).append("</title></head><body style=\"margin:0;padding:16px;background:#FFFFFF;")
                .append(FONT).append("\"><div style=\"max-width:560px;margin:0 auto;").append(TEXT).append("\">");
        paragraph(out, Line.of(message.greeting()), "");
        paragraph(out, message.lead(), "font-size:18px;");
        for (Section section : message.sections()) {
            if (section.heading() == null) {
                section.lines().forEach(line -> paragraph(out, line, ""));
                continue;
            }
            out.append("<h2 style=\"font-size:16px;margin:24px 0 8px;\">").append(escape(section.heading()))
                    .append("</h2><ul style=\"margin:0;padding:0 0 0 20px;\">");
            section.lines().forEach(line -> {
                out.append("<li style=\"margin:0 0 8px;\">").append(escape(line.text()));
                htmlLinks(out, line);
                out.append("</li>");
            });
            out.append("</ul>");
        }
        out.append("<p style=\"margin:24px 0;\"><a href=\"").append(escape(message.main().url()))
                .append("\" style=\"display:inline-block;background:#0F6CBD;color:#FFFFFF;text-decoration:none;font-weight:600;")
                .append("padding:12px 24px;border-radius:4px;\">").append(escape(message.main().label())).append("</a></p>")
                .append("<p style=\"color:#57606A;font-size:14px;margin:24px 0 0;\">").append(escape(message.note()));
        if (message.off() != null) {
            out.append("<br>");
            htmlLink(out, message.off());
        }
        return out.append("</p></div></body></html>").toString();
    }

    private static void paragraph(StringBuilder out, Line line, String style) {
        out.append("<p style=\"margin:0 0 16px;").append(style).append("\">").append(escape(line.text()));
        htmlLinks(out, line);
        out.append("</p>");
    }

    private static void htmlLinks(StringBuilder out, Line line) {
        if (!line.links().isEmpty()) {
            out.append("<br>");
            line.links().forEach(link -> htmlLink(out, link));
        }
    }

    private static void htmlLink(StringBuilder out, Link link) {
        out.append("<a href=\"").append(escape(link.url())).append("\" style=\"").append(LINK).append("\">")
                .append(escape(link.label())).append("</a>");
    }

    private static String escape(String value) {
        return HtmlUtils.htmlEscape(value, "UTF-8");
    }
}
