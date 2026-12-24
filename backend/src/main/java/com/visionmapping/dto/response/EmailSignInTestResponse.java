package com.visionmapping.dto.response;

/**
 * V93 (FR-93-07): the answer to "Send me a test email".
 *
 * @param sent   true when the mail server took the email
 * @param sentTo the Admin's own address, masked
 * @param reason empty when sent; NO_MAIL_SERVER or MAIL_FAILED otherwise
 */
public record EmailSignInTestResponse(boolean sent, String sentTo, String reason) {

    public static final String NO_MAIL_SERVER = "NO_MAIL_SERVER";
    public static final String MAIL_FAILED = "MAIL_FAILED";
}
