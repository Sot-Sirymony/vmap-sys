package com.visionmapping.entity.enums;

/** V21 (TF-FR-18, D-21-3): which first factor started a sign-in challenge; V24 (D-24-3): and opened a session. */
public enum SignInOrigin {
    PASSWORD,
    GOOGLE,
    /** V91 (FR-91-13): a passkey on the person's own device, unlocked by its fingerprint or face check. */
    BIOMETRIC,
    /** V93 (FR-93-12): a link or code sent by email. Fits sign_in_challenges.origin (10). */
    EMAIL
}
