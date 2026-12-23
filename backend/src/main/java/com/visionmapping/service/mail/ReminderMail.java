package com.visionmapping.service.mail;

import org.jspecify.annotations.Nullable;

/** V87 (FR-87-07): one reminder email, as plain text and as HTML with the same words and links. */
public record ReminderMail(String subject, String text, String html, @Nullable String unsubscribeUrl) {
}
