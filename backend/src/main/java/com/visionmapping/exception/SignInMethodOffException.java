package com.visionmapping.exception;

import java.io.Serial;

/**
 * V24 (SA-FR-10 to SA-FR-12): an Admin has turned this sign-in method off for
 * everyone but Admins. Answered 403 with a message saying which method to use.
 * For password sign-in it is raised only after the password matched, so it
 * tells a guesser nothing about the account.
 */
public class SignInMethodOffException extends RuntimeException {

    @Serial
    private static final long serialVersionUID = 1L;

    public static final String PASSWORD_OFF = "Password sign-in is turned off. Sign in with Google.";
    public static final String PASSWORD_SIGN_UP_OFF = "Sign-up with a password is turned off. Sign up with Google.";
    public static final String GOOGLE_OFF = "Google sign-in is turned off. Sign in with your password.";
    /** V91 (FR-91-30): only after a correct signature, so a stranger learns nothing about an account. */
    public static final String BIOMETRIC_OFF = "Biometric sign-in is turned off. Use your password or Google.";
    /** V93 (FR-93-14): email sign-in was turned off between the email and its use. */
    public static final String EMAIL_OFF = "Email sign-in is turned off. Sign in with your password or Google.";

    public SignInMethodOffException(String message) {
        super(message);
    }
}
