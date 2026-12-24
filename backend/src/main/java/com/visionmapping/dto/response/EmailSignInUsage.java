package com.visionmapping.dto.response;

/**
 * V93 (FR-93-04): the counts on the Email sign-in card.
 *
 * @param lastThirtyDays people who signed in by email in the last 30 days
 * @param openSessions   sessions opened by email that are still open
 * @param cannotUse      people the safety rules keep out: a privileged role without an authenticator app
 *                       (FR-93-17) or an email code as the second step (FR-93-18)
 */
public record EmailSignInUsage(long lastThirtyDays, long openSessions, long cannotUse) {
}
