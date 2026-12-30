import { tr } from '../i18n/translate';

/**
 * V104 (FR-104-37): every kind of event of the security log, grouped by topic. A test reads
 * `SecurityEventType.java` and fails when the server knows an event that is not here.
 */
export const SECURITY_TOPICS: { key: string; label: string; events: string[] }[] = [
  {
    key: 'sign-in',
    label: 'Sign-in and access',
    events: [
      'REGISTERED', 'LOGIN_SUCCEEDED', 'LOGIN_FAILED', 'LOGIN_LOCKED', 'LOGGED_OUT', 'PASSWORD_CHANGED', 'PASSWORD_RESET_REQUESTED',
      'PASSWORD_RESET_COMPLETED', 'PASSWORD_REMOVED_BY_OWNER', 'REFRESH_TOKEN_REUSED', 'INVALID_TOKEN', 'GOOGLE_SIGN_IN_SUCCEEDED',
      'GOOGLE_SIGN_IN_FAILED', 'GOOGLE_LINKED', 'BIOMETRIC_DEVICE_ADDED', 'BIOMETRIC_DEVICE_REMOVED', 'BIOMETRIC_DEVICE_REMOVED_BY_ADMIN',
      'BIOMETRIC_SIGN_IN_SUCCEEDED', 'BIOMETRIC_SIGN_IN_FAILED', 'BIOMETRIC_KEY_SUSPECT', 'EMAIL_SIGN_IN_REQUESTED', 'EMAIL_SIGN_IN_SENT',
      'EMAIL_SIGN_IN_REFUSED', 'EMAIL_SIGN_IN_SUCCEEDED', 'EMAIL_SIGN_IN_FAILED', 'EMAIL_SIGN_IN_MAIL_FAILED', 'EMAIL_ADDRESS_PROVEN',
      'BEHAVIOUR_CONSENT_GIVEN', 'BEHAVIOUR_CONSENT_WITHDRAWN', 'BEHAVIOUR_VERIFY_ASKED', 'BEHAVIOUR_SESSION_ENDED', 'ACCESS_DENIED',
      'NOT_OWNER', 'RATE_LIMITED',
    ],
  },
  {
    key: 'two-step',
    label: 'Two-step sign-in',
    events: [
      'TWO_FACTOR_ENABLED', 'TWO_FACTOR_DISABLED', 'TWO_FACTOR_METHOD_CHANGED', 'TWO_FACTOR_CHALLENGE_STARTED', 'TWO_FACTOR_VERIFIED',
      'TWO_FACTOR_FAILED', 'TWO_FACTOR_LOCKED', 'RECOVERY_CODE_USED', 'RECOVERY_CODES_REGENERATED', 'TRUSTED_DEVICE_ADDED',
      'TRUSTED_DEVICE_REMOVED', 'TWO_FACTOR_RESET_BY_ADMIN', 'TWO_FACTOR_SETUP_SKIPPED', 'STEP_UP_CODE_SENT', 'STEP_UP_VERIFIED',
      'STEP_UP_FAILED', 'STEP_UP_LOCKED', 'STEP_UP_SKIPPED_NO_MAIL',
    ],
  },
  {
    key: 'accounts',
    label: 'Accounts and roles',
    events: [
      'ROLE_CHANGED', 'ROLE_CREATED', 'ROLE_UPDATED', 'ROLE_DELETED', 'ADMIN_BOOTSTRAPPED', 'USER_CREATED_BY_ADMIN', 'USER_UPDATED',
      'USER_BLOCKED', 'USER_UNBLOCKED', 'USER_DELETED_BY_ADMIN', 'INVITATION_SENT', 'INVITATION_ACCEPTED', 'ACCOUNT_EXPORTED',
      'ACCOUNT_DELETED',
    ],
  },
  { key: 'coaching', label: 'Coaching', events: ['COACH_VIEWED_PARTICIPANT', 'COHORT_CHANGED', 'COHORT_MEMBER_CHANGED'] },
  { key: 'sharing', label: 'Sharing', events: ['SHARE_LINK_CREATED', 'SHARE_LINK_OPENED', 'SHARE_LINK_REVOKED', 'EXCEL_IMPORTED', 'EXCEL_EXPORTED'] },
  {
    key: 'connector',
    label: 'Connector',
    events: [
      'CONNECTOR_CLIENT_REGISTERED', 'CONNECTOR_CONNECTED', 'CONNECTOR_DISCONNECTED', 'CONNECTOR_TOKEN_REUSED', 'CONNECTOR_SETTINGS_CHANGED',
      'CONNECTOR_TOOL_CALLED', 'CONNECTOR_FILE_DOWNLOADED', 'CONNECTOR_SCOPE_CHANGED',
    ],
  },
  {
    key: 'settings',
    label: 'Settings and content',
    events: [
      'AI_SETTINGS_CHANGED', 'AI_KEY_CHANGED', 'AI_KEY_REMOVED', 'AI_BUDGET_WARNING',
      'BIBLE_SETTINGS_CHANGED', 'BIBLE_KEY_CHANGED', 'BIBLE_KEY_REMOVED', 'SECURITY_ACCESS_CHANGED', 'APPROVED_RESOURCE_CHANGED',
      'MODULE_CONTENT_CHANGED', 'INTERFACE_TEXT_CHANGED', 'ISSUE_REPORT_TRIAGED',
    ],
  },
];

/** "LOGIN_FAILED" as "Login failed", in the chosen language. */
export function securityLabel(type: string): string {
  const words = type.toLowerCase().replace(/_/g, ' ');
  return tr(words.charAt(0).toUpperCase() + words.slice(1));
}
