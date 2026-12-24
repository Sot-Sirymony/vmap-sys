package com.visionmapping.dto.response;

import java.time.Instant;
import org.jspecify.annotations.Nullable;

/**
 * V24 (SA-FR-02): the sign-in method settings and how many people each method
 * affects. Counts leave out the Admin role (D-24-5). {@code canChange} is true
 * for Admins only (D-24-2).
 *
 * <p>V93 (FR-93-01 to FR-93-07): the two email sign-in switches, whether this
 * server can send email ({@code emailAvailable}), and the email card's counts.
 */
public record SecurityAccessResponse(
        boolean passwordSignIn,
        boolean googleSignIn,
        String twoFactorScope,
        boolean googleAvailable,
        boolean canChange,
        Instant updatedAt,
        @Nullable String updatedBy,
        MethodUsage password,
        MethodUsage google,
        // V91 (FR-91-01 to FR-91-05, FR-91-11): switch 1, switch 2, whether this server is set up, and the counts.
        boolean biometricSignIn,
        boolean biometricForUsers,
        boolean biometricAvailable,
        BiometricUsage biometric,
        // V93 (FR-93-01 to FR-93-04): the same for email sign-in.
        boolean emailSignIn,
        boolean emailForUsers,
        boolean emailAvailable,
        EmailSignInUsage email) {

    /**
     * @param accounts     active non-Admin accounts that can use the method
     * @param onlyWay      of those, how many have no other way to sign in
     * @param openSessions open non-Admin sessions opened with the method
     */
    public record MethodUsage(long accounts, long onlyWay, long openSessions) {
    }

    /**
     * V91 (FR-91-05): biometric sign-in counts every role, as it can be turned off for Admins too (D-91-8).
     *
     * @param people       active accounts with at least one saved device
     * @param devices      their saved devices
     * @param openSessions open sessions opened with biometrics
     * @param othersOpenSessions of those, the sessions of people who are not Admins (ended by switch 2 off)
     */
    public record BiometricUsage(long people, long devices, long openSessions, long othersOpenSessions) {
    }
}
