package com.visionmapping.security.audit;

/** V10 (SEC-09-01): every kind of event the security log records. */
public enum SecurityEventType {
    // sign-in and sessions
    REGISTERED,
    LOGIN_SUCCEEDED,
    LOGIN_FAILED,
    LOGIN_LOCKED,
    LOGGED_OUT,
    PASSWORD_CHANGED,
    PASSWORD_RESET_REQUESTED,
    PASSWORD_RESET_COMPLETED,
    REFRESH_TOKEN_REUSED,
    INVALID_TOKEN,
    // V14 Google sign-in (GA-FR-33): a reason code, never a token
    GOOGLE_SIGN_IN_SUCCEEDED,
    GOOGLE_SIGN_IN_FAILED,
    GOOGLE_LINKED,
    // V91 biometric sign-in (passkeys): never a key, challenge or signature
    BIOMETRIC_DEVICE_ADDED,
    BIOMETRIC_DEVICE_REMOVED,
    BIOMETRIC_DEVICE_REMOVED_BY_ADMIN,
    BIOMETRIC_SIGN_IN_SUCCEEDED,
    BIOMETRIC_SIGN_IN_FAILED,
    BIOMETRIC_KEY_SUSPECT,
    // V21 two-factor sign-in (TF-NFR-05): never a code, secret or token
    TWO_FACTOR_ENABLED,
    TWO_FACTOR_DISABLED,
    TWO_FACTOR_METHOD_CHANGED,
    TWO_FACTOR_CHALLENGE_STARTED,
    TWO_FACTOR_VERIFIED,
    TWO_FACTOR_FAILED,
    TWO_FACTOR_LOCKED,
    RECOVERY_CODE_USED,
    RECOVERY_CODES_REGENERATED,
    TRUSTED_DEVICE_ADDED,
    TRUSTED_DEVICE_REMOVED,
    TWO_FACTOR_RESET_BY_ADMIN,
    TWO_FACTOR_SETUP_SKIPPED,
    // V20 "Verify it's you" (SV-NFR-05): never the code itself
    STEP_UP_CODE_SENT,
    STEP_UP_VERIFIED,
    STEP_UP_FAILED,
    STEP_UP_LOCKED,
    STEP_UP_SKIPPED_NO_MAIL,
    // refused requests
    ACCESS_DENIED,
    NOT_OWNER,
    RATE_LIMITED,
    // people and data
    ROLE_CHANGED,
    COACH_VIEWED_PARTICIPANT,
    SHARE_LINK_CREATED,
    SHARE_LINK_OPENED,
    SHARE_LINK_REVOKED,
    EXCEL_IMPORTED,
    EXCEL_EXPORTED,
    ACCOUNT_EXPORTED,
    ACCOUNT_DELETED,
    // admin changes (SEC-08-06)
    AI_SETTINGS_CHANGED,
    AI_KEY_CHANGED,
    AI_KEY_REMOVED,
    // V140 (FR-140-04): the YouVersion connection.
    BIBLE_SETTINGS_CHANGED,
    BIBLE_KEY_CHANGED,
    BIBLE_KEY_REMOVED,
    // V10 SEC-09-04: AI spending passed 80% or 100% of the monthly budget, or jumped in one hour.
    AI_BUDGET_WARNING,
    // V23 UM-FR-41: the first admin made from ADMIN_BOOTSTRAP_EMAIL.
    ADMIN_BOOTSTRAPPED,
    // V23 UM-FR-42: an account blocked or unblocked by someone with "Manage users".
    USER_BLOCKED,
    USER_UNBLOCKED,
    // V23 UM-FR-42: roles created, changed (permissions added and removed) and deleted.
    ROLE_CREATED,
    ROLE_UPDATED,
    ROLE_DELETED,
    // V24 SA-FR-08: sign-in methods or the two-step scope changed by an Admin.
    SECURITY_ACCESS_CHANGED,
    // V23 phase 5 (UM-FR-42): accounts an admin creates, edits and deletes, and their invitations.
    USER_CREATED_BY_ADMIN,
    USER_UPDATED,
    USER_DELETED_BY_ADMIN,
    INVITATION_SENT,
    INVITATION_ACCEPTED,
    APPROVED_RESOURCE_CHANGED,
    MODULE_CONTENT_CHANGED,
    INTERFACE_TEXT_CHANGED,
    COHORT_CHANGED,
    COHORT_MEMBER_CHANGED,
    ISSUE_REPORT_TRIAGED,
    // V72 FR-72-21: the Claude connector. Never a token, a code or what a tool returned.
    CONNECTOR_CLIENT_REGISTERED,
    CONNECTOR_CONNECTED,
    CONNECTOR_DISCONNECTED,
    CONNECTOR_TOKEN_REUSED,
    CONNECTOR_SETTINGS_CHANGED,
    CONNECTOR_TOOL_CALLED,
    /** V73 (FR-73-31): a file Claude made was downloaded through its one-time link. */
    CONNECTOR_FILE_DOWNLOADED,
    /** V73 (FR-73-27): the person stopped sharing private reflections with a connected app. */
    CONNECTOR_SCOPE_CHANGED,
    // V93 (FR-93-38): email sign-in. Never a link, a code, or the full address of someone without an account.
    EMAIL_SIGN_IN_REQUESTED,
    EMAIL_SIGN_IN_SENT,
    EMAIL_SIGN_IN_REFUSED,
    EMAIL_SIGN_IN_SUCCEEDED,
    EMAIL_SIGN_IN_FAILED,
    /** V93 (FR-93-39): the mail server did not take a sign-in email. */
    EMAIL_SIGN_IN_MAIL_FAILED,
    EMAIL_ADDRESS_PROVEN,
    PASSWORD_REMOVED_BY_OWNER,
    // V92 FR-92-40: the behaviour check. Never a measurement, a score or a result.
    BEHAVIOUR_CONSENT_GIVEN,
    BEHAVIOUR_CONSENT_WITHDRAWN,
    BEHAVIOUR_VERIFY_ASKED,
    BEHAVIOUR_SESSION_ENDED
}
