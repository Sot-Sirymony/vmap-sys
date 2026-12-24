package com.visionmapping.exception;

import java.io.Serial;
import org.springframework.http.HttpStatus;

/**
 * V91 (BRD 91.0.0, FR-91-30): an answer about biometric sign-in or a saved
 * device that the page acts on. {@code code} says what happened. The message
 * never holds a key, challenge or signature.
 */
public class PasskeyException extends RuntimeException {

    @Serial
    private static final long serialVersionUID = 1L;

    /** 410: the one-time challenge is unknown, used, expired or for something else. Start again. */
    public static final String ENDED = "BIOMETRIC_ENDED";
    /** 400: the device's answer did not check out (signature, address, person not verified, malformed). */
    public static final String INVALID = "BIOMETRIC_INVALID";
    /** 400: the device is not saved in VMS (FR-91-30). */
    public static final String UNKNOWN_DEVICE = "BIOMETRIC_UNKNOWN_DEVICE";
    /** 403: biometric sign-in is turned off for this person (FR-91-14). */
    public static final String NOT_ALLOWED = "BIOMETRIC_NOT_ALLOWED";
    /** 409: the device is already saved, or the person has 10 devices (FR-91-19, FR-91-20). */
    public static final String CONFLICT = "BIOMETRIC_CONFLICT";
    /** 403: the device's use counter went backwards; it may have been copied (FR-91-31). */
    public static final String SUSPECT = "BIOMETRIC_SUSPECT";

    static final String ENDED_MESSAGE = "This fingerprint or face check has ended. Try again.";
    static final String INVALID_MESSAGE = "The fingerprint or face check could not be confirmed. Try again or use your password.";
    static final String UNKNOWN_MESSAGE = "This device is not set up for VMS. Sign in another way, then add it in Settings, Security.";
    static final String SUSPECT_MESSAGE = "This device was refused because it may have been copied. Sign in another way and "
            + "remove it in Settings, Security.";

    private final transient HttpStatus status;
    private final String code;

    public PasskeyException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public static PasskeyException ended() {
        return new PasskeyException(HttpStatus.GONE, ENDED, ENDED_MESSAGE);
    }

    public static PasskeyException invalid() {
        return new PasskeyException(HttpStatus.BAD_REQUEST, INVALID, INVALID_MESSAGE);
    }

    public static PasskeyException unknownDevice() {
        return new PasskeyException(HttpStatus.BAD_REQUEST, UNKNOWN_DEVICE, UNKNOWN_MESSAGE);
    }

    public static PasskeyException notAllowed() {
        return new PasskeyException(HttpStatus.FORBIDDEN, NOT_ALLOWED, SignInMethodOffException.BIOMETRIC_OFF);
    }

    public static PasskeyException suspect() {
        return new PasskeyException(HttpStatus.FORBIDDEN, SUSPECT, SUSPECT_MESSAGE);
    }

    public static PasskeyException conflict(String message) {
        return new PasskeyException(HttpStatus.CONFLICT, CONFLICT, message);
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }
}
